'use strict';

const { createSubmissionProcessor, sendJson } = require('./_lib/submissionCore');

const processor = createSubmissionProcessor();

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Method Not Allowed' });
    return;
  }
  await processor.handleSubmission(req, res);
};
