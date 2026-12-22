/**
 * MLC · Webinar "Lean Presentation Design 2.0" (21/01/2027, IT 12:00 · EN 17:00)
 * Vercel Serverless Function: iscrizione + ActiveCampaign
 *
 * Usa le stesse variabili ambiente dell'handler dei colori
 * (AC_API_URL, AC_API_KEY, AC_LIST_NAME, ALLOWED_ORIGIN, SETUP_TOKEN).
 * Opzionali: AC_TAG_LPD_IT, AC_TAG_LPD_EN per cambiare il nome dei tag.
 *
 * Tag applicati:
 *   [registered] 2027_01_21_LPD2_ITA
 *   [registered] 2027_01_21_LPD2_ENG
 *
 * NOTA: la logica del tag è delete + re-add. NON semplificarla: ActiveCampaign
 * è idempotente sul POST contactTag, quindi al secondo invio l'automation con
 * trigger "Tag is added" non ripartirebbe.
 *
 * Controllo: /api/register-lpd?setup=1&token=SETUP_TOKEN
 */

const AC_URL = (process.env.AC_API_URL || '').replace(/\/+$/, '');
const AC_KEY = process.env.AC_API_KEY || '';
const LIST_NAME = process.env.AC_LIST_NAME || 'WEBINARS';

const EVENT = 'Lean Presentation Design 2.0 · 21/01/2027';
const TAGS = {
  it: process.env.AC_TAG_LPD_IT || '[registered] 2027_01_21_LPD2_ITA',
  en: process.env.AC_TAG_LPD_EN || '[registered] 2027_01_21_LPD2_ENG'
};

async function ac(path, options = {}) {
  const res = await fetch(`${AC_URL}/api/3${path}`, {
    ...options,
    headers: { 'Api-Token': AC_KEY, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const text = await res.text();
  let body = {};
  try { body = text ? JSON.parse(text) : {}; } catch (e) { body = { raw: text }; }
  if (!res.ok) {
    const err = new Error(`AC ${res.status} on ${path}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

async function resolveListId(name) {
  const data = await ac(`/lists?filters[name]=${encodeURIComponent(name)}`);
  const found = (data.lists || []).find(l => l.name === name);
  if (found) return found.id;
  const created = await ac('/lists', {
    method: 'POST',
    body: JSON.stringify({ list: { name, stringid: name.toLowerCase().replace(/\s+/g, '-'), sender_url: 'https://mlcpresentations.com', sender_reminder: 'Ti sei iscritto a un webinar MLC.' } })
  });
  return created.list.id;
}

async function resolveTagId(name) {
  const data = await ac(`/tags?search=${encodeURIComponent(name)}`);
  const found = (data.tags || []).find(t => t.tag === name);
  if (found) return found.id;
  const created = await ac('/tags', {
    method: 'POST',
    body: JSON.stringify({ tag: { tag: name, tagType: 'contact', description: EVENT } })
  });
  return created.tag.id;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET' && req.query.setup === '1') {
    if (!process.env.SETUP_TOKEN || req.query.token !== process.env.SETUP_TOKEN) {
      return res.status(403).json({ error: 'forbidden' });
    }
    try {
      const listId = await resolveListId(LIST_NAME);
      const tagIta = await resolveTagId(TAGS.it);
      const tagEng = await resolveTagId(TAGS.en);
      return res.status(200).json({ ok: true, listId, tags: { it: { name: TAGS.it, id: tagIta }, en: { name: TAGS.en, id: tagEng } } });
    } catch (e) {
      return res.status(500).json({ error: e.message, detail: e.body });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!AC_URL || !AC_KEY) return res.status(500).json({ error: 'ActiveCampaign non configurato' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const firstName = (body.nome || '').trim();
    const lastName = (body.cognome || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const role = (body.ruolo || '').trim();
    const company = (body.azienda || '').trim();
    const lang = body.lang === 'en' ? 'en' : 'it';

    if (!firstName || !lastName || !role || !company || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ error: 'dati mancanti o non validi' });
    }

    // 1. upsert contatto
    const sync = await ac('/contact/sync', {
      method: 'POST',
      body: JSON.stringify({ contact: { email, firstName, lastName, fieldValues: [] } })
    });
    const contactId = sync.contact.id;

    // 2. lista WEBINARS
    const listId = await resolveListId(LIST_NAME);
    await ac('/contactLists', {
      method: 'POST',
      body: JSON.stringify({ contactList: { list: listId, contact: contactId, status: 1 } })
    });

    // 3. tag: delete + re-add per ri-triggerare l'automation
    const tagName = TAGS[lang];
    const tagId = await resolveTagId(tagName);
    const existing = await ac(`/contacts/${contactId}/contactTags`);
    const match = (existing.contactTags || []).find(ct => String(ct.tag) === String(tagId));
    if (match) await ac(`/contactTags/${match.id}`, { method: 'DELETE' });
    await ac('/contactTags', {
      method: 'POST',
      body: JSON.stringify({ contactTag: { contact: contactId, tag: tagId } })
    });

    return res.status(200).json({ ok: true, tag: tagName });
  } catch (e) {
    console.error('register-lpd', e.message, e.body);
    return res.status(500).json({ error: 'registration failed' });
  }
};
