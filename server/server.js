'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '..');

// .env 파일이 있으면 프로세스 환경변수로 로드 (기존 환경변수 우선)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));
loadEnvFile(path.join(__dirname, '.env'));

// 서버 측 정답 및 보기 기준표 (클라이언트 점수 변조 방지)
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
  '응답ID',
  '제출시각(KST)',
  '학번',
  '이름',
  '총점',
  '정답수',
  '1번_선택답',
  '1번_정답여부',
  '2번_선택답',
  '2번_정답여부',
  '3번_선택답',
  '3번_정답여부',
  '4번_선택답',
  '4번_정답여부',
  '5번_선택답',
  '5번_정답여부',
  '코멘트1',
  '코멘트2'
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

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
    submissionId,
    submittedAtKst,
    studentId,
    studentName,
    score,
    `${correctCount}/${totalQuestions}`,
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
    commentEasy,
    commentImprove
  ];

  return {
    ok: true,
    record: {
      submissionId,
      submittedAt,
      submittedAtKst,
      studentId,
      studentName,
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

function createServiceAccountClientFromEnv() {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID;
  if (!spreadsheetId) return null;

  let clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';
  let privateKey = process.env.GOOGLE_PRIVATE_KEY || '';

  if ((!clientEmail || !privateKey) && process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE) {
    const keyPath = path.resolve(ROOT_DIR, process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE);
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
    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}${urlPath}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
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
    const range = encodeURIComponent(`${sheetName}!A1:A`);
    const existing = await sheetsRequest(`/values/${range}`);
    const values = Array.isArray(existing.values) ? existing.values : [];

    if (values.length === 0) {
      const headerRange = encodeURIComponent(`${sheetName}!A1:R1`);
      await sheetsRequest(`/values/${headerRange}?valueInputOption=RAW`, {
        method: 'PUT',
        body: JSON.stringify({ values: [SHEET_HEADERS] })
      });
      return false;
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

function createAppHandler(options = {}) {
  const sheetsClient =
    options.sheetsClient !== undefined
      ? options.sheetsClient
      : createServiceAccountClientFromEnv() || createAppsScriptClientFromEnv();

  const completedCache = new Map();
  const inFlightMap = new Map();

  function sendJson(res, statusCode, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(statusCode, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(body);
  }

  function isSafePublicAsset(urlPath) {
    if (urlPath === '/' || urlPath === '/index.html') return 'index.html';
    if (urlPath === '/styles.css') return 'styles.css';
    if (urlPath.startsWith('/js/') && !urlPath.includes('..')) {
      return urlPath.slice(1);
    }
    if (urlPath.startsWith('/assets/') && !urlPath.includes('..')) {
      return urlPath.slice(1);
    }
    return null;
  }

  function serveStatic(req, res, urlPath) {
    const relPath = isSafePublicAsset(urlPath);
    if (!relPath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const fullPath = path.resolve(ROOT_DIR, relPath);
    if (!fullPath.startsWith(ROOT_DIR)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    fs.readFile(fullPath, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream'
      });
      res.end(content);
    });
  }

  function readJsonBody(req, maxBytes = 64 * 1024) {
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

    // 1) 이미 처리 완료된 submissionId는 중복 저장 없이 동일 성공 응답 반환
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

    // 2) 동시 다발 중복 클릭 방지 (같은 submissionId가 저장 중이면 동일 Promise 공유)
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

  return function requestHandler(req, res) {
    const parsedUrl = new URL(req.url, 'http://localhost');
    const pathname = parsedUrl.pathname;

    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        sheetsConfigured: Boolean(sheetsClient)
      });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/submissions') {
      handleSubmission(req, res);
      return;
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      serveStatic(req, res, pathname);
      return;
    }

    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
  };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const server = http.createServer(createAppHandler());
  server.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

module.exports = {
  createAppHandler,
  validateAndGradePayload,
  QUIZ_KEY,
  SHEET_HEADERS
};
