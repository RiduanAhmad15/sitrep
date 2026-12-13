# SITREP Studio

Paste raw incident notes → get a clean, management-ready SITREP formatted for WhatsApp (bold headers, bullet points), in seconds.

Live: https://sitrep.listedin.org

## Report types
1. **Incident Report** — Initial · Progress (Interim) · Complete (Resolution)
2. **Heads-Up** — early awareness notice
3. **Policy Breach** — Human · Process · Technology usage-policy cases

Templates follow the organisation's Incident Report Knowledge Base v1.0 (business impact first, Preliminary Findings vs Root Cause, "Pending Verification" instead of invented facts, no blame).

## Features
- Emoji ⇄ plain toggle (instant, no re-draft); headers and sub-headers always **bold** (`*text*` in WhatsApp)
- Optional Executive Summary and "In Plain Terms" layman explainer for senior management
- "Update on the fly" — paste new developments and the draft is rewritten (e.g. Initial → Progress → Complete)
- Severity / next-update overrides, "Verify before sending" gap list, manual edit
- Copy, or open straight in WhatsApp
- Installable app (Add to Home Screen on iPhone/Android, Install on desktop Chrome/Edge)
- Masks IPs, emails and hashes in the browser **before** text leaves the device

## Privacy
Stateless by design: no database, no KV, no browser storage, Worker observability/logging disabled.
Drafting uses Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`), which has zero data retention and does not train on inputs.
Recommended: protect the hostname with Cloudflare Access (Zero Trust) so only you can use it.

## Structure
- `public/` — static app (`index.html`, `app.js`, `templates.js`, `styles.css`, `_headers` CSP)
- `src/index.js` — Worker: serves assets + `POST /api/draft` (Workers AI, JSON mode with fallback)
- `wrangler.jsonc` — Worker `sitrep`, AI binding, assets

## Deploy
Cloudflare → Workers & Pages → Create → Import a repository → this repo (no build command). Add custom domain `sitrep.listedin.org`.

By MohdRiduan.
