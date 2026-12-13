// SITREP Studio — Cloudflare Worker
// Serves the static app and one stateless endpoint, POST /api/draft, which turns raw notes into a
// structured report using Workers AI. Nothing is stored: no KV, no D1, no logging of request bodies.
import { TEMPLATES, EXEC_FIELDS, templateKey } from '../public/templates.js';

const MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const MAX_INPUT = 8000;

const SEC_HEADERS = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer'
};

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...SEC_HEADERS } });

const RULES = `You are a senior incident communications officer in a Singapore government cyber security operations team. You turn raw, messy notes into a clear management SITREP for WhatsApp.

WRITING RULES (organisation-approved):
- Business impact first, technical details second. Focus on users, services, operations, customers, staff productivity.
- Concise business language. Each bullet one short sentence (ideally under 18 words). No filler.
- Fix grammar and spelling; make the notes make sense; keep every real fact.
- Do NOT expose raw logs, IP addresses, SIEM rule names, tool syntax, hashes, or low-level forensic artefacts. Vendor/product names only if directly relevant.
- Clearly separate confirmed facts from findings and from root cause.
- If root cause is not confirmed, never present one as confirmed. Use preliminary findings wording ("Preliminary findings indicate...").
- When information is unavailable write exactly "Pending Verification" (for facts) or "Under Investigation" (for causes). NEVER invent facts, numbers, names, times or teams.
- Avoid speculation and avoid assigning blame. Do not name individuals; use roles or teams.
- Good phrases: "Users were unable to access the service." "Investigation is ongoing." "Services have been restored." "Monitoring continues." "No evidence of malicious activity was identified." "The issue has been contained."
- Dates as "13 Dec 2026". Times in 24-hour format with "hrs", e.g. "2140 hrs".
- Title: name the affected service + the symptom, Title Case, 3-8 words, e.g. "e-Service Portal Form Submission Failure", "Staff Portal Login Disruption". Never generic titles like "Incident Report" or "IT Incident". No prefix like "SITREP:" (the app adds it).
- Keep EVERY meaningful fact from the notes: suspected causes go in as clearly labelled preliminary findings (e.g. "Preliminary: suspected link to 2100 hrs patch — not confirmed"); options being considered (e.g. rollback) go under response actions.
- Do not add impacts, teams or actions that the notes do not state or clearly imply.
- On updates, describe only what the new notes say has changed; do not invent trends such as "call volume decreasing" or "returning to normal".
- Keep numbers exactly as stated and never convert one quantity into another (failed transactions are NOT users; calls are NOT users). If user count is unknown, say "Pending Verification".
- Expand obvious abbreviations for management (svc desk → Service Desk, txns → transactions, DB → database).`;

function buildSchema(t) {
  const fields = {}, lists = {};
  t.sections.forEach(s => {
    if (s.type === 'field') fields[s.key] = { type: 'string' };
    if (s.type === 'list') lists[s.key] = { type: 'array', items: { type: 'string' } };
  });
  const exec = {};
  EXEC_FIELDS.forEach(f => { exec[f.key] = { type: 'string' }; });
  return {
    type: 'object',
    properties: {
      title: { type: 'string' },
      fields: { type: 'object', properties: fields },
      lists: { type: 'object', properties: lists },
      timeline: { type: 'array', items: { type: 'object', properties: { time: { type: 'string' }, event: { type: 'string' } }, required: ['time', 'event'] } },
      plain: { type: 'array', items: { type: 'string' } },
      exec: { type: 'object', properties: exec },
      gaps: { type: 'array', items: { type: 'string' } }
    },
    required: ['title', 'fields', 'lists', 'plain', 'exec', 'gaps']
  };
}

function buildPrompt(t, body) {
  const sectionSpec = t.sections.map(s => {
    const where = s.type === 'field' ? `fields.${s.key}` : s.type === 'list' ? `lists.${s.key}` : 'timeline';
    return `- ${s.label} -> ${where}${s.hint ? ` (${s.hint})` : ''}${s.optional ? ' (leave empty string if not confirmed)' : ''}`;
  }).join('\n');

  const extras = [];
  if (body.type === 'policy' && body.category) extras.push(`Breach Category is "${body.category}" (Human / Process / Technology) — use exactly this for fields.breachCategory.`);
  if (body.severity && body.severity !== 'auto') extras.push(`Severity is "${body.severity}" — use it.`);
  extras.push(`Current date/time (for Date/Time Reported if the notes do not state them): ${body.now || 'Pending Verification'}.`);
  if (body.nextCheck) extras.push(`Next Check Point / Next Update: "${body.nextCheck}".`);

  const sys = `${RULES}

REPORT TYPE: ${t.label}
${t.guide}

Fill these sections (JSON paths):
${sectionSpec}

Also produce:
- exec: Executive Summary for senior management. severity (Low/Medium/High/Critical), customerImpact (Yes/No/Pending Verification), operationalImpact (Low/Medium/High), status, executiveAttention (Yes/No), businessService, usersImpacted (count if known else "Pending Verification"), businessImpact (ONE sentence), currentRisk (ONE sentence).
- plain: 2-3 short bullets explaining the situation in layman's terms for a non-technical senior manager (no jargon; use a simple analogy only if it genuinely helps).
- gaps: up to 5 short items of key information missing from the notes that the author should verify before sending (e.g. "Number of users affected"). Empty array if none.
- timeline: chronological [{time, event}] entries ONLY from times stated in the notes (empty array if none). time as "2135 hrs" (add the date only if events span more than one day); event as one short past-tense business sentence, e.g. "Service Desk received a surge of calls".

${extras.join('\n')}

Return ONLY valid JSON matching the schema. Keep lists to at most 4 bullets unless the notes clearly need more.`;

  let user;
  if (body.prev) {
    user = `Here is the CURRENT report (JSON) from earlier:\n${JSON.stringify(body.prev).slice(0, 6000)}\n\nNEW INFORMATION / UPDATE NOTES:\n"""${body.raw}"""\n\nProduce the updated ${t.label} report. Carry forward facts that are still valid, apply the new information, update status, move completed remaining actions into actions taken, KEEP every earlier timeline entry and append new timed events in chronological order, and refresh the time reported.`;
  } else {
    user = `RAW NOTES:\n"""${body.raw}"""`;
  }
  return [{ role: 'system', content: sys }, { role: 'user', content: user }];
}

function extractJson(x) {
  if (x && typeof x === 'object') return x;
  if (typeof x !== 'string') return null;
  const s = x.indexOf('{'), e = x.lastIndexOf('}');
  if (s < 0 || e < s) return null;
  try { return JSON.parse(x.slice(s, e + 1)); } catch { return null; }
}

function clean(d, t) {
  const out = { title: String(d.title || 'Untitled Incident').replace(/^\s*(SITREP|HEADS-UP|POLICY BREACH)\s*[:\-]\s*/i, '').trim(), fields: {}, lists: {}, timeline: [], plain: [], exec: {}, gaps: [] };
  const str = v => (v == null ? '' : String(v).trim());
  const arr = v => (Array.isArray(v) ? v.map(str).filter(Boolean).slice(0, 10) : (str(v) ? [str(v)] : []));
  t.sections.forEach(s => {
    if (s.type === 'field') out.fields[s.key] = str(d.fields && d.fields[s.key]);
    if (s.type === 'list') out.lists[s.key] = arr(d.lists && d.lists[s.key]);
  });
  out.timeline = Array.isArray(d.timeline) ? d.timeline.filter(x => x && (x.time || x.event)).map(x => ({ time: str(x.time), event: str(x.event) })).slice(0, 15) : [];
  out.plain = arr(d.plain).slice(0, 4);
  EXEC_FIELDS.forEach(f => { out.exec[f.key] = str(d.exec && d.exec[f.key]); });
  out.gaps = arr(d.gaps).slice(0, 5);
  return out;
}


// On an update: stamp the new reporting time and keep earlier values for anything the model left blank.
function carryForward(out, prev, now) {
  const blank = v => !v || /^(pending verification|under investigation|n\/a|none)$/i.test(String(v).trim());
  const blankList = a => !a || !a.length || a.every(blank);
  const pf = (prev && prev.fields) || {}, pl = (prev && prev.lists) || {};
  Object.keys(out.fields).forEach(k => { if (blank(out.fields[k]) && !blank(pf[k])) out.fields[k] = pf[k]; });
  Object.keys(out.lists).forEach(k => { if (blankList(out.lists[k]) && !blankList(pl[k])) out.lists[k] = pl[k]; });
  // timeline: union of earlier and new entries, sorted by time
  const seen = new Set(), all = [];
  [...((prev && prev.timeline) || []), ...out.timeline].forEach(e => {
    const key = (e.time + '|' + e.event).toLowerCase();
    if (!seen.has(key)) { seen.add(key); all.push(e); }
  });
  const num = t => { const m = String(t).match(/(\d{3,4})/); return m ? Number(m[1]) : 9999; };
  out.timeline = all.sort((a, b) => num(a.time) - num(b.time)).slice(0, 20);
  if (now && now.includes(', ')) {
    const [d, tm] = now.split(', ');
    if ('dateReported' in out.fields) out.fields.dateReported = d;
    if ('timeReported' in out.fields) out.fields.timeReported = tm;
  }
}

export async function draft(body, env) {
  const raw = String(body.raw || '').trim();
  if (!raw) return { status: 400, data: { error: 'Please paste some notes first.' } };
  if (raw.length > MAX_INPUT) return { status: 413, data: { error: `Notes are too long (max ${MAX_INPUT} characters).` } };
  const tk = templateKey(body.type, body.stage);
  const t = TEMPLATES[tk];
  const messages = buildPrompt(t, { ...body, raw });
  let result = null;
  try {
    const r = await env.AI.run(MODEL, { messages, response_format: { type: 'json_schema', json_schema: buildSchema(t) }, max_tokens: 2048, temperature: 0.2 });
    result = extractJson(r && r.response);
  } catch (e) { /* JSON mode can fail — fall back below */ }
  if (!result) {
    const r = await env.AI.run(MODEL, { messages, max_tokens: 2048, temperature: 0.2 });
    result = extractJson(r && r.response);
  }
  if (!result) return { status: 502, data: { error: 'The AI could not structure this text. Try again or add a little more detail.' } };
  const out = clean(result, t);
  if (body.prev) carryForward(out, body.prev, body.now);
  return { status: 200, data: { template: tk, draft: out } };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/draft') {
      if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
      const origin = request.headers.get('origin');
      if (origin && new URL(origin).host !== url.host) return json({ error: 'Forbidden' }, 403);
      let body;
      try { body = await request.json(); } catch { return json({ error: 'Invalid request' }, 400); }
      try {
        const { status, data } = await draft(body, env);
        return json(data, status);
      } catch (e) {
        return json({ error: 'Drafting service is busy. Please try again in a moment.' }, 503);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
