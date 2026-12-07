(function (global) {
  'use strict';

  const QUIZ_QUESTIONS = [
    {
      id: 'q1',
      topic: '함수 정의와 호출',
      prompt: '아래처럼 함수를 정의만 하고 아직 호출하지 않았을 때, 화면에 출력되는 결과로 옳은 것은?',
      codeSnippet: 'def fhello():\n    print("함수를 호출했습니다!")',
      options: [
        '"함수를 호출했습니다!"가 바로 출력된다.',
        '아무것도 출력되지 않는다.',
        '문법 오류가 발생한다.',
        'fhello라는 글자가 출력된다.'
      ],
      correctIndex: 1,
      explanation:
        'def로 함수를 정의하기만 하면 컴퓨터가 함수 내용만 기억해 둘 뿐 실행되지는 않습니다. 실행하려면 fhello()처럼 이름 뒤에 괄호를 붙여 호출해야 합니다.'
    },
    {
      id: 'q2',
      topic: '매개변수와 인수',
      prompt: 'def funca(na, nb): 함수를 funca(10, 20)으로 호출했을 때, 각 용어를 올바르게 짝지은 것은?',
      codeSnippet: 'def funca(na, nb):\n    nc = na + nb\n    print(na, "+", nb, "=", nc)\n\nfunca(10, 20)',
      options: [
        'na, nb는 인수이고 10, 20은 매개변수이다.',
        'na, nb는 반환값이고 10, 20은 함수 이름이다.',
        'na, nb는 매개변수이고 10, 20은 인수이다.',
        'na, nb와 10, 20은 모두 문자열이다.'
      ],
      correctIndex: 2,
      explanation:
        '매개변수(na, nb)는 함수가 전달받는 값을 담는 이름이고, 인수(10, 20)는 함수를 호출할 때 실제로 전달하는 값입니다.'
    },
    {
      id: 'q3',
      topic: '정수와 실수',
      prompt: '다음 코드를 실행했을 때 출력되는 결과는 무엇인가요?',
      codeSnippet: 'def add(a, b):\n    return a + b\n\nprint(add(1.5, 2.5))',
      options: [
        '4',
        '4.0',
        '1.5 + 2.5',
        '"4.0"'
      ],
      correctIndex: 1,
      explanation:
        '소수점이 있는 실수 1.5와 2.5를 더하면 파이썬은 실수 자료형을 유지해 4.0을 반환하고 출력합니다.'
    },
    {
      id: 'q4',
      topic: '문자열과 리스트',
      prompt: '다음 중 파이썬에서 여러 온도를 담은 리스트 [5, 10, 7]을 함수의 인수로 올바르게 전달한 코드는?',
      codeSnippet: null,
      options: [
        'show_temperatures(5, 10, 7)',
        'show_temperatures("5, 10, 7")',
        'show_temperatures([5, 10, 7])',
        'show_temperatures(list: 5, 10, 7)'
      ],
      correctIndex: 2,
      explanation:
        '리스트는 대괄호 [ ]로 묶어 표현하므로 show_temperatures([5, 10, 7])처럼 작성해야 리스트 전체가 하나의 인수로 전달됩니다.'
    },
    {
      id: 'q5',
      topic: '딕셔너리',
      prompt: '딕셔너리 {"아침": 5, "점심": 10, "저녁": 7}에서 키와 값을 한 쌍씩 꺼내기 위해 사용한 메서드는 무엇인가요?',
      codeSnippet: 'def show_weather(temperatures):\n    for time, temperature in temperatures.items():\n        print(time, "온도는", temperature, "도이다.")',
      options: [
        '.keys()',
        '.values()',
        '.items()',
        '.split()'
      ],
      correctIndex: 2,
      explanation:
        '딕셔너리의 .items() 메서드를 사용하면 (키, 값) 쌍을 하나씩 꺼내 time과 temperature 변수에 담아 반복 처리할 수 있습니다.'
    }
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class QuizManager {
    constructor({ listEl, countEl, resultPanelEl, onSelectionChange, onProceedToComments }) {
      this.listEl = listEl;
      this.countEl = countEl;
      this.resultPanelEl = resultPanelEl;
      this.onSelectionChange = onSelectionChange;
      this.onProceedToComments = onProceedToComments;
      this.selected = {};
      this.submitted = false;
      this.gradingResult = null;
    }

    getTotalQuestions() {
      return QUIZ_QUESTIONS.length;
    }

    getAnsweredCount() {
      return Object.keys(this.selected).length;
    }

    isAllAnswered() {
      return this.getAnsweredCount() === QUIZ_QUESTIONS.length;
    }

    reset() {
      this.selected = {};
      this.submitted = false;
      this.gradingResult = null;
      this.resultPanelEl.classList.add('hidden');
      this.resultPanelEl.innerHTML = '';
      this.render();
      this.notifyChange();
    }

    getSelectedAnswersMap() {
      const map = {};
      QUIZ_QUESTIONS.forEach((q) => {
        map[q.id] = this.selected[q.id];
      });
      return map;
    }

    getGradingResult() {
      return this.gradingResult;
    }

    notifyChange() {
      this.countEl.textContent = String(this.getAnsweredCount());
      if (typeof this.onSelectionChange === 'function') {
        this.onSelectionChange({
          answeredCount: this.getAnsweredCount(),
          totalQuestions: QUIZ_QUESTIONS.length,
          allAnswered: this.isAllAnswered(),
          submitted: this.submitted
        });
      }
    }

    render() {
      const highlight = global.highlightPythonLine || escapeHtml;

      this.listEl.innerHTML = QUIZ_QUESTIONS.map((q, qIdx) => {
        const chosenIdx = this.selected[q.id];
        const isCorrect = this.submitted && chosenIdx === q.correctIndex;
        const isWrong = this.submitted && chosenIdx !== q.correctIndex;

        const codeHtml = q.codeSnippet
          ? `<pre class="quiz-code-snippet"><code>${q.codeSnippet
              .split('\n')
              .map((line) => highlight(line))
              .join('\n')}</code></pre>`
          : '';

        const optionsHtml = q.options
          .map((optText, optIdx) => {
            const isSelected = chosenIdx === optIdx;
            let stateClass = '';
            if (this.submitted) {
              if (optIdx === q.correctIndex) stateClass = 'is-correct';
              else if (isSelected && optIdx !== q.correctIndex) stateClass = 'is-wrong';
            } else if (isSelected) {
              stateClass = 'is-selected';
            }

            const marker = ['A', 'B', 'C', 'D'][optIdx];
            return `
              <button
                type="button"
                class="quiz-option-btn ${stateClass}"
                data-qid="${q.id}"
                data-opt="${optIdx}"
                ${this.submitted ? 'disabled' : ''}
                aria-pressed="${isSelected ? 'true' : 'false'}"
              >
                <span class="option-marker">${marker}</span>
                <span class="option-text">${escapeHtml(optText)}</span>
              </button>
            `;
          })
          .join('');

        const chosenLabel =
          typeof chosenIdx === 'number'
            ? `${['A', 'B', 'C', 'D'][chosenIdx]}. ${escapeHtml(q.options[chosenIdx])}`
            : '-';

        const explanationHtml = this.submitted
          ? `
            <div class="quiz-explanation ${isCorrect ? 'exp-correct' : 'exp-wrong'}">
              <div class="exp-badge-row">
                <span class="exp-badge">${isCorrect ? '정답입니다!' : '오답입니다'}</span>
                <span class="exp-answer-ref">선택한 답: ${chosenLabel}</span>
                <span class="exp-answer-ref">정답: ${['A', 'B', 'C', 'D'][q.correctIndex]}. ${escapeHtml(
                  q.options[q.correctIndex]
                )}</span>
              </div>
              <p class="exp-text">${escapeHtml(q.explanation)}</p>
            </div>
          `
          : '';

        return `
          <article class="card quiz-question-card ${isCorrect ? 'card-correct' : ''} ${
          isWrong ? 'card-wrong' : ''
        }" data-question-id="${q.id}">
            <div class="quiz-q-top">
              <span class="quiz-q-num">문항 ${qIdx + 1}</span>
              <span class="quiz-q-topic">${escapeHtml(q.topic)}</span>
            </div>
            <h2 class="quiz-q-prompt">${escapeHtml(q.prompt)}</h2>
            ${codeHtml}
            <div class="quiz-options-grid">
              ${optionsHtml}
            </div>
            ${explanationHtml}
          </article>
        `;
      }).join('');

      if (!this.submitted) {
        this.listEl.querySelectorAll('.quiz-option-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const qid = btn.dataset.qid;
            const optIdx = Number(btn.dataset.opt);
            this.selected[qid] = optIdx;
            this.render();
            this.notifyChange();
          });
        });
      }
    }

    grade() {
      if (!this.isAllAnswered()) return null;
      if (this.submitted && this.gradingResult) return this.gradingResult;

      this.submitted = true;
      let correctCount = 0;

      const answers = QUIZ_QUESTIONS.map((q) => {
        const selectedIndex = this.selected[q.id];
        const isCorrect = selectedIndex === q.correctIndex;
        if (isCorrect) correctCount += 1;
        return {
          questionId: q.id,
          topic: q.topic,
          selectedIndex,
          selectedOptionText: q.options[selectedIndex],
          correctIndex: q.correctIndex,
          correctOptionText: q.options[q.correctIndex],
          isCorrect
        };
      });

      const totalQuestions = QUIZ_QUESTIONS.length;
      const score = Math.round((correctCount / totalQuestions) * 100);

      this.gradingResult = {
        score,
        correctCount,
        totalQuestions,
        answers
      };

      this.render();
      this.renderResultSummary(score, correctCount, totalQuestions);
      this.notifyChange();
      this.resultPanelEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

      return this.gradingResult;
    }

    renderResultSummary(score, correctCount, totalQuestions) {
      let mascotComment = '';
      let mascotSrc = 'assets/irumae.png';
      if (score === 100) {
        mascotComment = '완벽해요! 파이썬 함수의 기초부터 딕셔너리 전달까지 모두 정확하게 이해했군요!';
        mascotSrc = 'assets/irumae.png';
      } else if (score >= 60) {
        mascotComment = '잘했어요! 문항별 해설을 확인한 뒤 마지막 코멘트를 작성하러 가 볼까요?';
        mascotSrc = 'assets/irumae.png';
      } else {
        mascotComment = '수고했어요! 아래 해설로 헷갈렸던 개념을 짚어 보고 코멘트를 작성해 주세요!';
        mascotSrc = 'assets/irumae.png';
      }

      this.resultPanelEl.innerHTML = `
        <div class="card result-summary-card">
          <div class="result-top">
            <img src="${mascotSrc}" alt="이루매" class="result-mascot" />
            <div class="result-score-info">
              <span class="concept-category">채점 결과</span>
              <h2 class="result-score-heading">
                <strong>${score}점</strong> <span>(${correctCount} / ${totalQuestions}문항 정답)</span>
              </h2>
              <p class="result-mascot-msg">${escapeHtml(mascotComment)}</p>
            </div>
          </div>

          <div class="result-next-row">
            <button type="button" class="btn btn-primary" id="resultToCommentBtn">
              코멘트 입력하러 가기 →
            </button>
          </div>
        </div>
      `;
      this.resultPanelEl.classList.remove('hidden');

      const proceedBtn = document.getElementById('resultToCommentBtn');
      if (proceedBtn && typeof this.onProceedToComments === 'function') {
        proceedBtn.addEventListener('click', () => {
          this.onProceedToComments();
        });
      }
    }
  }

  global.QuizManager = QuizManager;
})(window);
