'use strict';

const { createSubmissionProcessor, sendJson } = require('./_lib/submissionCore');

const processor = createSubmissionProcessor();

module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Method Not Allowed' });
    return;
  }
  sendJson(res, 200, {
    ok: true,
    sheetsConfigured: processor.sheetsConfigured
  });
};
