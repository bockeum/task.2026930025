/**
 * Google Apps Script 웹 앱 템플릿 (서버 측 비공개 Webhook 방식 선택 시 사용)
 * 주의: 이 스크립트를 배포한 웹 앱 URL과 SECRET은 반드시 서버의 .env에만 보관하고
 * 프런트엔드 코드에 절대 포함하지 마세요.
 */

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, status: 'ready' })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var payload = JSON.parse(e.postData.contents);
    var expectedSecret = PropertiesService.getScriptProperties().getProperty('APPS_SCRIPT_SECRET') || '';

    if (expectedSecret && payload.secret !== expectedSecret) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Unauthorized' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = PropertiesService.getScriptProperties().getProperty('SHEET_NAME') || '응답';
    var sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);

    // 기존 16열 헤더도 현재 제출 데이터의 열 순서로 맞춘다.
    if (Array.isArray(payload.headers) && payload.headers.length === 18) {
      sheet.getRange(1, 1, 1, 18).setValues([payload.headers]);
    }

    var submissionId = payload.record && payload.record.submissionId;
    var rowValues = payload.record && payload.record.rowValues;

    if (!submissionId || !Array.isArray(rowValues) || rowValues.length !== 18) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Invalid record payload' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    // submissionId 기준 중복 저장 방지
    var lastRow = sheet.getLastRow();
    if (lastRow > 1) {
      var existingIds = sheet.getRange(2, 18, lastRow - 1, 1).getValues();
      for (var i = 0; i < existingIds.length; i++) {
        if (existingIds[i][0] === submissionId) {
          return ContentService.createTextOutput(
            JSON.stringify({ ok: true, duplicate: true, submissionId: submissionId })
          ).setMimeType(ContentService.MimeType.JSON);
        }
      }
    }

    sheet.appendRow(rowValues);

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, duplicate: false, submissionId: submissionId })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
