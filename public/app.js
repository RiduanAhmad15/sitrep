// SITREP Studio — browser logic. Everything lives in memory only; nothing is written to storage.
import { TEMPLATES, EXEC_FIELDS, templateKey } from './templates.js';

const $ = s => document.querySelector(s);
const st = { type: 'ir', stage: 'initial', cat: 'Human', current: null, edited: false };

/* ---------- helpers ---------- */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = d => `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
const fmtTime = d => `${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')} hrs`;
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function nextCheck() {
  const v = $('#next').value;
  if (!v) return '';
  if (v === 'none') return 'As required';
  const d = new Date();
  if (v === 'eod') { d.setHours(18, 0, 0, 0); return `${fmtTime(d)} (end of day)`; }
  d.setMinutes(d.getMinutes() + Number(v));
  return fmtTime(d);
}

function mask(t) {
  if (!$('#mask').checked) return t;
  return t
    .replace(/\b[\w.+-]+@[\w-]+(\.[\w-]+)+\b/g, '[email]')
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?:\/\d{1,2})?\b/g, '[IP]')
    .replace(/\b(?:[0-9a-f]{1,4}:){3,7}[0-9a-f]{1,4}\b/gi, '[IP]')
    .replace(/\b[a-f0-9]{32,128}\b/gi, '[hash]');
}

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 1800);
}

/* ---------- render to WhatsApp text ---------- */
const PEND = 'Pending Verification';
function render() {
  if (!st.current) return '';
  const { template, draft } = st.current;
  const t = TEMPLATES[template];
  const emo = $('#tEmoji').checked;
  const E = e => (emo && e ? e + ' ' : '');
  const bullet = emo ? '• ' : '- ';
  const f = { ...draft.fields };
  const now = new Date();

  // user-chosen overrides win over the model
  if (!f.dateReported) f.dateReported = fmtDate(now);
  if (!f.timeReported) f.timeReported = fmtTime(now);
  if ('severity' in f && $('#sev').value !== 'auto') f.severity = $('#sev').value;
  if ('nextCheckPoint' in f && nextCheck()) f.nextCheckPoint = nextCheck();
  if (template === 'policy') f.breachCategory = st.cat;

  const out = [`${E(t.titleEmoji)}*[${t.prefix}: ${draft.title}]${t.titleSuffix || ''}*`];

  if ($('#tExec').checked) {
    const ex = { ...draft.exec };
    if ($('#sev').value !== 'auto') ex.severity = $('#sev').value;
    out.push('', `${E('📊')}*EXECUTIVE SUMMARY*`);
    EXEC_FIELDS.forEach(x => out.push(`*${x.label}:* ${ex[x.key] || PEND}`));
  }

  let prev = null, plainDone = false;
  const addPlain = () => {
    if (plainDone || !$('#tPlain').checked || !draft.plain.length) return;
    plainDone = true;
    out.push('', `${E('💡')}*In Plain Terms*`);
    draft.plain.forEach(p => out.push(bullet + p));
  };

  t.sections.forEach(s => {
    if (s.type === 'field') {
      const v = f[s.key];
      if (s.optional && !v) return;
      if (prev && prev !== 'field') out.push('');
      if (!prev) out.push('');
      out.push(`${E(s.emoji)}*${s.label}:* ${v || PEND}`);
    } else {
      addPlain();
      out.push('', `${E(s.emoji)}*${s.label}*`);
      if (s.type === 'list') {
        const items = draft.lists[s.key] || [];
        (items.length ? items : [PEND]).forEach(i => out.push(bullet + i));
      } else {
        const tl = draft.timeline || [];
        (tl.length ? tl : [{ time: '', event: PEND }]).forEach(x => out.push(bullet + (x.time ? `${x.time} – ` : '') + x.event));
      }
    }
    prev = s.type;
  });
  addPlain();
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// WhatsApp markup → safe HTML for the preview
function waToHtml(text) {
  return esc(text)
    .replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
    .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, '$1<i>$2</i>');
}

function show() {
  const txt = render();
  $('#preview').innerHTML = waToHtml(txt);
  if (!st.edited) $('#editor').value = txt;
  const g = st.current ? st.current.draft.gaps : [];
  $('#gaps').hidden = !g.length;
  $('#gaps').innerHTML = g.length ? '<b>⚠ Verify before sending</b><ul>' + g.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
  $('#empty').hidden = !!st.current;
  $('#result').hidden = !st.current;
}
const finalText = () => (st.edited ? $('#editor').value : render());

/* ---------- API ---------- */
async function callApi(raw, prev) {
  const body = {
    type: st.type, stage: st.stage, category: st.cat,
    severity: $('#sev').value, nextCheck: nextCheck(),
    now: `${fmtDate(new Date())}, ${fmtTime(new Date())}`,
    raw: mask(raw), prev: prev || null
  };
  $('#err').hidden = true; $('#busy').hidden = false;
  $('#busyTxt').textContent = prev ? 'Updating draft…' : 'Drafting…';
  $('#go').disabled = true; $('#goUpd').disabled = true;
  try {
    const r = await fetch('/api/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.draft) throw new Error(data.error || `Request failed (${r.status})`);
    st.current = { template: data.template, draft: data.draft };
    st.edited = false; $('#editor').hidden = true; $('#preview').hidden = false; $('#edit').textContent = '✏️ Edit';
    show();
    return true;
  } catch (e) {
    $('#err').textContent = e.message || 'Something went wrong.'; $('#err').hidden = false;
    return false;
  } finally {
    $('#busy').hidden = true; $('#go').disabled = false; $('#goUpd').disabled = false;
  }
}

/* ---------- UI wiring ---------- */
document.querySelectorAll('.type').forEach(b => b.addEventListener('click', () => {
  st.type = b.dataset.type;
  document.querySelectorAll('.type').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
  $('#segStage').hidden = st.type !== 'ir';
  $('#segCat').hidden = st.type !== 'policy';
}));
document.querySelectorAll('#segStage button').forEach(b => b.addEventListener('click', () => {
  st.stage = b.dataset.stage;
  document.querySelectorAll('#segStage button').forEach(x => x.classList.toggle('on', x === b));
}));
document.querySelectorAll('#segCat button').forEach(b => b.addEventListener('click', () => {
  st.cat = b.dataset.cat;
  document.querySelectorAll('#segCat button').forEach(x => x.classList.toggle('on', x === b));
  if (st.current && st.current.template === 'policy') show();
}));

$('#raw').addEventListener('input', () => { $('#cnt').textContent = `${$('#raw').value.length} / 8000`; });
$('#go').addEventListener('click', () => {
  const raw = $('#raw').value.trim();
  if (!raw) { toast('Paste some notes first'); $('#raw').focus(); return; }
  callApi(raw, null);
});
$('#goUpd').addEventListener('click', async () => {
  const raw = $('#upd').value.trim();
  if (!raw) { toast('Add the new information first'); $('#upd').focus(); return; }
  if (await callApi(raw, st.current && st.current.draft)) { $('#upd').value = ''; toast('Draft updated'); }
});
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    (document.activeElement === $('#upd') ? $('#goUpd') : $('#go')).click();
  }
});

['#tEmoji', '#tExec', '#tPlain', '#sev', '#next'].forEach(id => $(id).addEventListener('change', () => {
  if (!st.current) return;
  if (st.edited) { st.edited = false; $('#editor').hidden = true; $('#preview').hidden = false; $('#edit').textContent = '✏️ Edit'; toast('Manual edits replaced'); }
  show();
}));

$('#edit').addEventListener('click', () => {
  const editing = $('#editor').hidden;
  if (editing) { $('#editor').value = finalText(); st.edited = true; }
  else { $('#preview').innerHTML = waToHtml($('#editor').value); }
  $('#editor').hidden = !editing; $('#preview').hidden = editing;
  $('#edit').textContent = editing ? '👁 Preview' : '✏️ Edit';
});

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; }
  catch {
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}
$('#copy').addEventListener('click', async () => { toast((await copyText(finalText())) ? 'Copied — paste into WhatsApp' : 'Copy failed'); });
$('#wa').addEventListener('click', () => {
  window.open('https://wa.me/?text=' + encodeURIComponent(finalText()), '_blank', 'noopener');
});
$('#clear').addEventListener('click', () => {
  st.current = null; st.edited = false;
  $('#raw').value = ''; $('#upd').value = ''; $('#cnt').textContent = '0 / 8000';
  $('#err').hidden = true; show(); $('#raw').focus();
});

show();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
