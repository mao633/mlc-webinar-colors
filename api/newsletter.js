/**
 * MLC · Hub webinar: iscrizione all'avviso sui prossimi webinar
 * Vercel Serverless Function + ActiveCampaign
 *
 * Usa le stesse variabili ambiente di register-lpd
 * (AC_API_URL, AC_API_KEY, AC_LIST_NAME, ALLOWED_ORIGIN, SETUP_TOKEN).
 * Opzionale: AC_TAG_NEWSLETTER per cambiare il nome del tag.
 *
 * Tag applicato: [newsletter] MLC_Webinar
 * La logica del tag è delete + re-add, come negli altri handler: serve a far
 * ripartire un'eventuale automation con trigger "Tag is added".
 *
 * Controllo/creazione tag: /api/newsletter?setup=1&token=SETUP_TOKEN
 */

const AC_URL = (process.env.AC_API_URL || '').replace(/\/+$/, '');
const AC_KEY = process.env.AC_API_KEY || '';
const LIST_NAME = process.env.AC_LIST_NAME || 'WEBINARS';
const TAG = process.env.AC_TAG_NEWSLETTER || '[newsletter] MLC_Webinar';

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
    body: JSON.stringify({ list: { name, stringid: name.toLowerCase().replace(/\s+/g, '-'), sender_url: 'https://mlcpresentations.com', sender_reminder: 'Ti sei iscritto agli avvisi sui webinar MLC.' } })
  });
  return created.list.id;
}

async function resolveTagId(name) {
  const data = await ac(`/tags?search=${encodeURIComponent(name)}`);
  const found = (data.tags || []).find(t => t.tag === name);
  if (found) return found.id;
  const created = await ac('/tags', {
    method: 'POST',
    body: JSON.stringify({ tag: { tag: name, tagType: 'contact', description: 'Avviso sui prossimi webinar MLC (hub)' } })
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
      const tagId = await resolveTagId(TAG);
      return res.status(200).json({ ok: true, listId, tag: { name: TAG, id: tagId } });
    } catch (e) {
      return res.status(500).json({ error: e.message, detail: e.body });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });
  if (!AC_URL || !AC_KEY) return res.status(500).json({ error: 'ActiveCampaign non configurato' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const email = (body.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ error: 'email non valida' });
    }

    const sync = await ac('/contact/sync', {
      method: 'POST',
      body: JSON.stringify({ contact: { email, fieldValues: [] } })
    });
    const contactId = sync.contact.id;

    const listId = await resolveListId(LIST_NAME);
    await ac('/contactLists', {
      method: 'POST',
      body: JSON.stringify({ contactList: { list: listId, contact: contactId, status: 1 } })
    });

    const tagId = await resolveTagId(TAG);
    const existing = await ac(`/contacts/${contactId}/contactTags`);
    const match = (existing.contactTags || []).find(ct => String(ct.tag) === String(tagId));
    if (match) await ac(`/contactTags/${match.id}`, { method: 'DELETE' });
    await ac('/contactTags', {
      method: 'POST',
      body: JSON.stringify({ contactTag: { contact: contactId, tag: tagId } })
    });

    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('newsletter', e.message, e.body);
    return res.status(500).json({ error: 'subscription failed' });
  }
};
