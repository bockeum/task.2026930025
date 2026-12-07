'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const QUIZ_KEY = [
  {
    id: 'q1',
    correctIndex: 1,
    options: [
      '"함수를 호출했습니다!"가 바로 출력된다.',
      '아무것도 출력되지 않는다.',
      '문법 오류가 발생한다.',
      'fhello라는 글자가 출력된다.'
    ]
  },
  {
    id: 'q2',
    correctIndex: 2,
    options: [
      'na, nb는 인수이고 10, 20은 매개변수이다.',
      'na, nb는 반환값이고 10, 20은 함수 이름이다.',
      'na, nb는 매개변수이고 10, 20은 인수이다.',
      'na, nb와 10, 20은 모두 문자열이다.'
    ]
  },
  {
    id: 'q3',
    correctIndex: 1,
    options: ['4', '4.0', '1.5 + 2.5', '"4.0"']
  },
  {
    id: 'q4',
    correctIndex: 2,
    options: [
      'show_temperatures(5, 10, 7)',
      'show_temperatures("5, 10, 7")',
      'show_temperatures([5, 10, 7])',
      'show_temperatures(list: 5, 10, 7)'
    ]
  },
  {
    id: 'q5',
    correctIndex: 2,
    options: ['.keys()', '.values()', '.items()', '.split()']
  }
];

const OPTION_MARKERS = ['A', 'B', 'C', 'D'];

const SHEET_HEADERS = [
  '학번',
  '이름',
  '학과',
  '제출시각',
  '1번 선택답',
  '1번 정답여부',
  '2번 선택답',
  '2번 정답여부',
  '3번 선택답',
  '3번 정답여부',
  '4번 선택답',
  '4번 정답여부',
  '5번 선택답',
  '5번 정답여부',
  '총점',
  '코멘트1',
  '코멘트2',
  '제출ID'
];

function formatKstTimestamp(date) {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  return formatter.format(date);
}

function validateAndGradePayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: '올바른 요청 형식이 아닙니다.' };
  }

  const submissionId = typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(submissionId)) {
    return { ok: false, error: '유효하지 않은 응답 식별자입니다. 새로고침 후 다시 시도해 주세요.' };
  }

  const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
  if (!/^\d+$/.test(studentId) || studentId.length > 30) {
    return { ok: false, error: '학번은 숫자(0~9)로만 이루어져야 합니다.' };
  }

  const studentName = typeof body.studentName === 'string' ? body.studentName.trim() : '';
  if (!studentName || studentName.length > 60) {
    return { ok: false, error: '이름을 정확히 입력해 주세요.' };
  }

  const department = typeof body.department === 'string' ? body.department.trim() : '';
  if (!department || department.length > 100) {
    return { ok: false, error: '학과를 입력해 주세요.' };
  }

  const selectedAnswers = body.selectedAnswers;
  if (!selectedAnswers || typeof selectedAnswers !== 'object') {
    return { ok: false, error: '퀴즈 응답 데이터가 누락되었습니다.' };
  }

  let correctCount = 0;
  const gradedQuestions = [];
  for (const q of QUIZ_KEY) {
    const idx = selectedAnswers[q.id];
    if (!Number.isInteger(idx) || idx < 0 || idx >= q.options.length) {
      return { ok: false, error: `${q.id.toUpperCase()} 문항의 선택 답안이 올바르지 않습니다.` };
    }
    const isCorrect = idx === q.correctIndex;
    if (isCorrect) correctCount += 1;
    gradedQuestions.push({
      questionId: q.id,
      selectedIndex: idx,
      selectedText: `${OPTION_MARKERS[idx]}. ${q.options[idx]}`,
      correctIndex: q.correctIndex,
      correctText: `${OPTION_MARKERS[q.correctIndex]}. ${q.options[q.correctIndex]}`,
      isCorrect
    });
  }

  const commentEasy = typeof body.commentEasy === 'string' ? body.commentEasy.trim() : '';
  const commentImprove = typeof body.commentImprove === 'string' ? body.commentImprove.trim() : '';
  if (!commentEasy || commentEasy.length > 2000) {
    return { ok: false, error: '코멘트1을 입력해 주세요.' };
  }
  if (!commentImprove || commentImprove.length > 2000) {
    return { ok: false, error: '코멘트2를 입력해 주세요.' };
  }

  const totalQuestions = QUIZ_KEY.length;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const now = new Date();
  const submittedAt = now.toISOString();
  const submittedAtKst = formatKstTimestamp(now);

  const rowValues = [
    studentId,
    studentName,
    department,
    submittedAtKst,
    gradedQuestions[0].selectedText,
    gradedQuestions[0].isCorrect ? 'O' : 'X',
    gradedQuestions[1].selectedText,
    gradedQuestions[1].isCorrect ? 'O' : 'X',
    gradedQuestions[2].selectedText,
    gradedQuestions[2].isCorrect ? 'O' : 'X',
    gradedQuestions[3].selectedText,
    gradedQuestions[3].isCorrect ? 'O' : 'X',
    gradedQuestions[4].selectedText,
    gradedQuestions[4].isCorrect ? 'O' : 'X',
    score,
    commentEasy,
    commentImprove,
    submissionId
  ];

  return {
    ok: true,
    record: {
      submissionId,
      submittedAt,
      submittedAtKst,
      studentId,
      studentName,
      department,
      score,
      correctCount,
      totalQuestions,
      gradedQuestions,
      commentEasy,
      commentImprove,
      rowValues
    }
  };
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function createServiceAccountClientFromEnv(rootDir = path.resolve(__dirname, '../..')) {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
  if (!spreadsheetId) return null;

  let clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';
  let privateKey = process.env.GOOGLE_PRIVATE_KEY || '';

  if ((!clientEmail || !privateKey) && process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE) {
    const keyPath = path.resolve(rootDir, process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE);
    if (fs.existsSync(keyPath)) {
      const json = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
      clientEmail = json.client_email || clientEmail;
      privateKey = json.private_key || privateKey;
    }
  }

  if (!clientEmail || !privateKey) return null;
  privateKey = privateKey.replace(/\\n/g, '\n');

  const sheetName = process.env.GOOGLE_SHEET_NAME || '응답';
  let cachedToken = null;
  let tokenExpiresAt = 0;
  let sheetTabEnsured = false;

  async function getAccessToken() {
    const nowSec = Math.floor(Date.now() / 1000);
    if (cachedToken && nowSec < tokenExpiresAt - 60) {
      return cachedToken;
    }

    const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = base64UrlEncode(
      JSON.stringify({
        iss: clientEmail,
        scope: 'https://www.googleapis.com/auth/spreadsheets',
        aud: 'https://oauth2.googleapis.com/token',
        exp: nowSec + 3600,
        iat: nowSec
      })
    );
    const unsignedJwt = `${header}.${claims}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsignedJwt);
    const signature = base64UrlEncode(signer.sign(privateKey));
    const assertion = `${unsignedJwt}.${signature}`;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion
      })
    });

    if (!tokenRes.ok) {
      const detail = await tokenRes.text();
      throw new Error(`Google OAuth token error (${tokenRes.status}): ${detail}`);
    }

    const tokenData = await tokenRes.json();
    cachedToken = tokenData.access_token;
    tokenExpiresAt = nowSec + (tokenData.expires_in || 3600);
    return cachedToken;
  }

  async function sheetsRequest(urlPath, options = {}) {
    const token = await getAccessToken();
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}${urlPath}`,
      {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
      }
    );
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Google Sheets API error (${res.status}): ${text}`);
    }
    return res.json();
  }

  async function ensureSheetTabExists() {
    if (sheetTabEnsured) return;
    const meta = await sheetsRequest('?fields=sheets.properties.title');
    const titles = (meta.sheets || []).map((s) => s.properties && s.properties.title);
    if (!titles.includes(sheetName)) {
      await sheetsRequest(':batchUpdate', {
        method: 'POST',
        body: JSON.stringify({
          requests: [{ addSheet: { properties: { title: sheetName } } }]
        })
      });
    }
    sheetTabEnsured = true;
  }

  async function ensureHeadersAndCheckDuplicate(submissionId) {
    await ensureSheetTabExists();
    const range = encodeURIComponent(`${sheetName}!R1:R`);
    const existing = await sheetsRequest(`/values/${range}`);
    const values = Array.isArray(existing.values) ? existing.values : [];

    const headerRange = encodeURIComponent(`${sheetName}!A1:R1`);
    if (values.length === 0 || values[0][0] !== '제출ID') {
      await sheetsRequest(`/values/${headerRange}?valueInputOption=RAW`, {
        method: 'PUT',
        body: JSON.stringify({ values: [SHEET_HEADERS] })
      });
      if (values.length === 0) return false;
    }

    for (let i = 1; i < values.length; i += 1) {
      if (values[i] && values[i][0] === submissionId) {
        return true;
      }
    }
    return false;
  }

  return {
    async saveRecord(record) {
      const isDuplicate = await ensureHeadersAndCheckDuplicate(record.submissionId);
      if (isDuplicate) {
        return { duplicate: true };
      }

      const appendRange = encodeURIComponent(`${sheetName}!A:R`);
      await sheetsRequest(
        `/values/${appendRange}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        {
          method: 'POST',
          body: JSON.stringify({
            values: [record.rowValues]
          })
        }
      );
      return { duplicate: false };
    }
  };
}

function createAppsScriptClientFromEnv() {
  const webhookUrl = process.env.GOOGLE_APPS_SCRIPT_URL;
  if (!webhookUrl) return null;
  const secret = process.env.GOOGLE_APPS_SCRIPT_SECRET || '';

  return {
    async saveRecord(record) {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret,
          headers: SHEET_HEADERS,
          record: {
            submissionId: record.submissionId,
            submittedAt: record.submittedAt,
            submittedAtKst: record.submittedAtKst,
            studentId: record.studentId,
            studentName: record.studentName,
            department: record.department,
            score: record.score,
            correctCount: record.correctCount,
            totalQuestions: record.totalQuestions,
            gradedQuestions: record.gradedQuestions,
            commentEasy: record.commentEasy,
            commentImprove: record.commentImprove,
            rowValues: record.rowValues
          }
        })
      });

      let data = null;
      try {
        data = await res.json();
      } catch (_) {
        data = null;
      }

      if (!res.ok || !data || data.ok !== true) {
        throw new Error((data && data.error) || `Apps Script HTTP ${res.status}`);
      }
      return { duplicate: Boolean(data.duplicate) };
    }
  };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return Promise.resolve(JSON.parse(req.body));
      } catch (_) {
        return Promise.reject(new Error('INVALID_JSON'));
      }
    }
    return Promise.resolve(req.body);
  }

  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text));
      } catch (_) {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function createSubmissionProcessor(options = {}) {
  const sheetsClient =
    options.sheetsClient !== undefined
      ? options.sheetsClient
      : createServiceAccountClientFromEnv(options.rootDir) || createAppsScriptClientFromEnv();

  const completedCache = new Map();
  const inFlightMap = new Map();

  async function handleSubmission(req, res) {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      const msg =
        err.message === 'PAYLOAD_TOO_LARGE'
          ? '전송 데이터 크기가 너무 큽니다.'
          : '요청 본문(JSON)을 해석할 수 없습니다.';
      sendJson(res, 400, { ok: false, code: 'BAD_REQUEST', error: msg });
      return;
    }

    const validation = validateAndGradePayload(body);
    if (!validation.ok) {
      sendJson(res, 400, { ok: false, code: 'VALIDATION_ERROR', error: validation.error });
      return;
    }

    const record = validation.record;

    if (completedCache.has(record.submissionId)) {
      const cached = completedCache.get(record.submissionId);
      sendJson(res, 200, { ...cached, duplicate: true });
      return;
    }

    if (!sheetsClient) {
      sendJson(res, 503, {
        ok: false,
        code: 'SHEETS_NOT_CONFIGURED',
        error:
          '서버에 구글 시트 연동 설정이 완료되지 않았습니다. 관리자가 서버 환경변수를 설정한 뒤 다시 제출해 주세요.'
      });
      return;
    }

    let isOwner = false;
    let workPromise = inFlightMap.get(record.submissionId);
    if (!workPromise) {
      isOwner = true;
      workPromise = (async () => {
        const saveRes = await sheetsClient.saveRecord(record);
        const successResponse = {
          ok: true,
          duplicate: Boolean(saveRes && saveRes.duplicate),
          submissionId: record.submissionId,
          submittedAt: record.submittedAt,
          score: record.score,
          correctCount: record.correctCount,
          totalQuestions: record.totalQuestions
        };
        completedCache.set(record.submissionId, successResponse);
        return successResponse;
      })();
      inFlightMap.set(record.submissionId, workPromise);
    }

    try {
      const result = await workPromise;
      sendJson(res, 200, result);
    } catch (err) {
      console.error('[Google Sheets Save Error]', err);
      sendJson(res, 502, {
        ok: false,
        code: 'SHEETS_WRITE_FAILED',
        error: '구글 시트에 응답을 저장하는 중 오류가 발생했습니다. 잠시 후 다시 제출하기를 눌러 주세요.'
      });
    } finally {
      if (isOwner && inFlightMap.get(record.submissionId) === workPromise) {
        inFlightMap.delete(record.submissionId);
      }
    }
  }

  return {
    sheetsConfigured: Boolean(sheetsClient),
    handleSubmission
  };
}

module.exports = {
  QUIZ_KEY,
  SHEET_HEADERS,
  validateAndGradePayload,
  createServiceAccountClientFromEnv,
  createAppsScriptClientFromEnv,
  createSubmissionProcessor,
  sendJson
};
