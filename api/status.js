'use strict';
const { authed, send } = require('../lib/common');
module.exports = async (req, res) => {
  if (!authed(req)) return send(res, 401, { error: 'auth' });
  send(res, 200, { ai: !!process.env.GEMINI_API_KEY || process.env.FIT_MOCK_AI === '1', db: !!process.env.DATABASE_URL || process.env.FIT_MEMORY === '1' });
};
