'use strict';

const assert = require('assert');
const { PassThrough } = require('stream');
const fs = require('fs');
const path = require('path');
const { createAppHandler, validateAndGradePayload } = require('./server');

function invokeHandler(handler, method, urlPath, bodyObj = null) {
  return new Promise((resolve, reject) => {
    const req = new PassThrough();
    req.method = method;
    req.url = urlPath;
    req.headers = {};

    let statusCode = 200;
    const headers = {};
    const chunks = [];

    const res = {
      writeHead(code, hdrs = {}) {
        statusCode = code;
        Object.assign(headers, hdrs);
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try {
          json = JSON.parse(text);
        } catch (_) {
          json = null;
        }
        resolve({ status: statusCode, headers, text, json });
      }
    };

    try {
      handler(req, res);
      if (bodyObj) {
        req.end(JSON.stringify(bodyObj));
      } else {
        req.end();
      }
    } catch (err) {
      reject(err);
    }
  });
}

async function runTests() {
  // 1. Validate studentId accepts arbitrary digit length, rejects non-digits
  const vShort = validateAndGradePayload({
    submissionId: 'sub_test_0001',
    studentId: '12',
    studentName: '김이루',
    department: '컴퓨터공학과',
    selectedAnswers: { q1: 1, q2: 2, q3: 1, q4: 2, q5: 2 },
    commentEasy: '함수 정의가 쉬웠어요',
    commentImprove: '예제가 더 있으면 좋겠어요'
  });
  assert.strictEqual(vShort.ok, true);
  assert.strictEqual(vShort.record.score, 100);
  assert.strictEqual(vShort.record.correctCount, 5);
  assert.strictEqual(vShort.record.rowValues[2], '컴퓨터공학과');
  assert.strictEqual(vShort.record.rowValues[14], 100);
  assert.strictEqual(vShort.record.rowValues[17], 'sub_test_0001');

  const vNoDepartment = validateAndGradePayload({
    submissionId: 'sub_test_0004',
    studentId: '12',
    studentName: '김이루',
    selectedAnswers: { q1: 1, q2: 2, q3: 1, q4: 2, q5: 2 },
    commentEasy: '쉬웠어요',
    commentImprove: '예제를 추가해 주세요'
  });
  assert.strictEqual(vNoDepartment.ok, false);

  const vLong = validateAndGradePayload({
    submissionId: 'sub_test_0002',
    studentId: '20261234567890',
    studentName: '박함수',
    department: '수학과',
    selectedAnswers: { q1: 0, q2: 2, q3: 1, q4: 2, q5: 0 },
    commentEasy: '좋았습니다',
    commentImprove: '없습니다'
  });
  assert.strictEqual(vLong.ok, true);
  assert.strictEqual(vLong.record.score, 60);
  assert.strictEqual(vLong.record.correctCount, 3);

  const vNonDigit = validateAndGradePayload({
    submissionId: 'sub_test_0003',
    studentId: '2026A123',
    studentName: '홍길동',
    department: '경영학과',
    selectedAnswers: { q1: 1, q2: 2, q3: 1, q4: 2, q5: 2 },
    commentEasy: '좋아요',
    commentImprove: '없어요'
  });
  assert.strictEqual(vNonDigit.ok, false);

  // 2. Test unconfigured Sheets returns 503 ok:false (never fakes success)
  const unconfiguredHandler = createAppHandler({ sheetsClient: null });
  {
    const res = await invokeHandler(unconfiguredHandler, 'POST', '/api/submissions', {
      submissionId: 'sub_unconf_001',
      studentId: '2026001',
      studentName: '홍길동',
      department: '경영학과',
      selectedAnswers: { q1: 1, q2: 2, q3: 1, q4: 2, q5: 2 },
      commentEasy: '이해 쉬움',
      commentImprove: '개선점'
    });
    assert.strictEqual(res.status, 503);
    assert.strictEqual(res.json.ok, false);
  }

  // 3. Test mock Google Sheets handler: deduplication on concurrent & sequential retries + static asset security
  const savedRows = [];
  const mockClient = {
    async saveRecord(record) {
      await new Promise((r) => setTimeout(r, 40));
      savedRows.push(record.rowValues);
      return { duplicate: false };
    }
  };
  const handler = createAppHandler({ sheetsClient: mockClient });

  {
    const payload = {
      submissionId: 'sub_dedup_12345',
      studentId: '20261122',
      studentName: '이루매',
      department: '컴퓨터공학과',
      selectedAnswers: { q1: 1, q2: 2, q3: 1, q4: 2, q5: 2 },
      commentEasy: '설명이 친절함',
      commentImprove: '퀴즈 더 추가'
    };

    // Concurrent double-submit
    const [r1, r2] = await Promise.all([
      invokeHandler(handler, 'POST', '/api/submissions', payload),
      invokeHandler(handler, 'POST', '/api/submissions', payload)
    ]);
    assert.strictEqual(r1.status, 200);
    assert.strictEqual(r2.status, 200);
    assert.strictEqual(r1.json.ok, true);
    assert.strictEqual(r2.json.ok, true);
    assert.strictEqual(savedRows.length, 1, 'Concurrent duplicate submission must only save once');

    // Sequential retry
    const r3 = await invokeHandler(handler, 'POST', '/api/submissions', payload);
    assert.strictEqual(r3.status, 200);
    assert.strictEqual(r3.json.duplicate, true);
    assert.strictEqual(savedRows.length, 1, 'Sequential duplicate submission must only save once');
    assert.strictEqual(savedRows[0].length, 18);

    // Static public asset allowed, private server files blocked
    const home = await invokeHandler(handler, 'GET', '/');
    assert.strictEqual(home.status, 200);
    assert(home.text.includes('함수 학습과 퀴즈를 모두 마쳤어요. 수고했어요!'));

    const blocked1 = await invokeHandler(handler, 'GET', '/server/server.js');
    assert.strictEqual(blocked1.status, 404);
    const blocked2 = await invokeHandler(handler, 'GET', '/.env.example');
    assert.strictEqual(blocked2.status, 404);
    const blocked3 = await invokeHandler(handler, 'GET', '/package.json');
    assert.strictEqual(blocked3.status, 404);
  }

  // 4. Test Google Sheets failure returns 502 and does not cache failure as completed
  let attempts = 0;
  const flakyClient = {
    async saveRecord(record) {
      attempts += 1;
      if (attempts === 1) {
        throw new Error('Simulated Sheets outage');
      }
      return { duplicate: false };
    }
  };
  const flakyHandler = createAppHandler({ sheetsClient: flakyClient });
  {
    const payload = {
      submissionId: 'sub_retry_99999',
      studentId: '999',
      studentName: '재시도',
      department: '수학과',
      selectedAnswers: { q1: 1, q2: 2, q3: 1, q4: 2, q5: 2 },
      commentEasy: '쉬움',
      commentImprove: '개선'
    };
    const failRes = await invokeHandler(flakyHandler, 'POST', '/api/submissions', payload);
    assert.strictEqual(failRes.status, 502);
    assert.strictEqual(failRes.json.ok, false);

    const retryRes = await invokeHandler(flakyHandler, 'POST', '/api/submissions', payload);
    assert.strictEqual(retryRes.status, 200);
    assert.strictEqual(retryRes.json.ok, true);
    assert.strictEqual(attempts, 2);
  }

  // 5. Verify frontend contains no Google Sheets URLs, keys, or credentials and all IDs exist
  const rootDir = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(rootDir, 'js', 'app.js'), 'utf8');
  const adapterJs = fs.readFileSync(path.join(rootDir, 'js', 'sheetsAdapter.js'), 'utf8');

  assert(!/docs\.google\.com\/spreadsheets/i.test(adapterJs + appJs + html));
  assert(!/script\.google\.com/i.test(adapterJs + appJs + html));
  assert(!/PRIVATE KEY/i.test(adapterJs + appJs + html));

  // 6. Verify Vercel API handlers (including pre-parsed req.body)
  const vercelHealth = require('../api/health');
  const vercelSubmissions = require('../api/submissions');

  let healthStatus = 0;
  let healthBody = '';
  vercelHealth(
    { method: 'GET' },
    {
      writeHead(code) {
        healthStatus = code;
      },
      end(txt) {
        healthBody = txt;
      }
    }
  );
  assert.strictEqual(healthStatus, 200);
  assert.strictEqual(JSON.parse(healthBody).ok, true);

  let subStatus = 0;
  let subBody = '';
  await vercelSubmissions(
    {
      method: 'POST',
      body: {
        submissionId: 'sub_bad',
        studentId: 'abc',
        studentName: '',
        selectedAnswers: {},
        commentEasy: '',
        commentImprove: ''
      }
    },
    {
      writeHead(code) {
        subStatus = code;
      },
      end(txt) {
        subBody = txt;
      }
    }
  );
  assert.strictEqual(subStatus, 400);
  assert.strictEqual(JSON.parse(subBody).ok, false);

  const ids = [...appJs.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((m) => m[1]);
  const dynamicIds = new Set(['infoStepPill', 'quizStepPill', 'commentStepPill']);
  const missingIds = ids.filter((id) => !dynamicIds.has(id) && !html.includes(`id="${id}"`));
  assert.deepStrictEqual(missingIds, []);

  console.log('ALL TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
