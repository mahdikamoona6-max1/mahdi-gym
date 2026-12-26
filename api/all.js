'use strict';
const { authed, send } = require('../lib/common');
const store = require('../lib/store');
module.exports = async (req, res) => {
  try {
    if (!authed(req)) return send(res, 401, { error: 'auth' });
    const docs = {};
    for (const r of await store.all()) { if (!/^(profile|plan|weights|foods|supps|day-\d{4}-\d{2}-\d{2})$/.test(r.id)) continue; try { docs[r.id] = JSON.parse(r.data); } catch (e) {} }
    send(res, 200, { docs });
  } catch (e) { console.error(e); send(res, 500, { error: 'server' }); }
};
