(function (global) {
  'use strict';

  /**
   * 1회 응시당 고유한 응답 ID를 생성해 중복 저장을 방지합니다.
   * 시트 주소, API 키, 인증 정보 등 민감 정보는 프런트엔드에 포함하지 않습니다.
   */
  function generateSubmissionId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return `sub_${global.crypto.randomUUID()}`;
    }
    const rand = Math.random().toString(36).slice(2, 10);
    return `sub_${Date.now()}_${rand}`;
  }

  const QuizSheetStore = {
    endpoint: '/api/submissions',

    /**
     * 서버 측 검증 및 Google Sheets 저장 API로 응답을 전송합니다.
     * 서버가 ok: true를 반환한 경우에만 저장 성공으로 간주합니다.
     */
    async submitLearningResponse(payload) {
      try {
        const response = await fetch(this.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });

        let data = null;
        try {
          data = await response.json();
        } catch (_) {
          data = null;
        }

        if (!response.ok || !data || data.ok !== true) {
          return {
            ok: false,
            status: response.status,
            code: (data && data.code) || 'SERVER_ERROR',
            error:
              (data && data.error) ||
              `서버 저장에 실패했습니다. (HTTP ${response.status})`
          };
        }

        return {
          ok: true,
          duplicate: Boolean(data.duplicate),
          submissionId: data.submissionId,
          submittedAt: data.submittedAt,
          score: data.score,
          correctCount: data.correctCount,
          totalQuestions: data.totalQuestions
        };
      } catch (_) {
        return {
          ok: false,
          code: 'NETWORK_ERROR',
          error:
            '서버에 연결할 수 없습니다. 웹 서버가 실행 중인지와 네트워크 상태를 확인한 뒤 다시 제출해 주세요.'
        };
      }
    }
  };

  global.generateSubmissionId = generateSubmissionId;
  global.QuizSheetStore = QuizSheetStore;
})(window);
