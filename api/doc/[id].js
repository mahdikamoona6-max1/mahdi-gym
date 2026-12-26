'use strict';
const { authed, send, sameOrigin, limited, ipOf } = require('../../lib/common');
const store = require('../../lib/store');
module.exports = async (req, res) => {
  try {
    if (!authed(req)) return send(res, 401, { error: 'auth' });
    if (req.method !== 'GET' && !sameOrigin(req)) return send(res, 403, { error: 'origin' });
    if (limited('doc:' + ipOf(req), 600, 60000)) return send(res, 429, { error: 'many' });
    const { id } = req.query || {};
    // Whitelist of doc ids (also blocks __proto__ and friends).
    if (!/^(profile|plan|weights|foods|supps|day-\d{4}-\d{2}-\d{2})$/.test(id || '')) return send(res, 404, { error: 'nf' });
    if (req.method === 'PUT') {
      let d = req.body;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return send(res, 400, { error: 'json' }); } }
      if (!d || typeof d !== 'object' || Array.isArray(d)) return send(res, 400, { error: 'obj' });
      const s = JSON.stringify(d);
      if (s.length > 900000) return send(res, 413, { error: 'big' });
      await store.put(id, s);
      return send(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') { await store.del(id); return send(res, 200, { ok: true }); }
    send(res, 405, { error: 'method' });
  } catch (e) { console.error(e); send(res, 500, { error: 'server' }); }
};
