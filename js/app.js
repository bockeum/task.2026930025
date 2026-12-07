(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const lessons = global.PYFUNC_LESSONS || [];
    if (!lessons.length) return;

    const els = {
      progressLabel: document.getElementById('progressLabel'),
      progressPercent: document.getElementById('progressPercent'),
      progressTrack: document.getElementById('progressTrack'),
      progressFill: document.getElementById('progressFill'),
      stepPills: document.getElementById('stepPills'),
      stageBadge: document.getElementById('stageBadge'),

      introView: document.getElementById('introView'),
      startLearningBtn: document.getElementById('startLearningBtn'),
      lessonView: document.getElementById('lessonView'),
      studentInfoView: document.getElementById('studentInfoView'),
      quizView: document.getElementById('quizView'),
      commentView: document.getElementById('commentView'),
      completeView: document.getElementById('completeView'),
      bottomNav: document.getElementById('bottomNav'),

      conceptCategory: document.getElementById('conceptCategory'),
      conceptNumber: document.getElementById('conceptNumber'),
      conceptTitle: document.getElementById('conceptTitle'),
      conceptDesc: document.getElementById('conceptDesc'),
      keyPointText: document.getElementById('keyPointText'),

      mascotAvatarWrap: document.getElementById('mascotAvatarWrap'),
      mascotImg: document.getElementById('mascotImg'),
      mascotSpeech: document.getElementById('mascotSpeech'),
      speechBubble: document.getElementById('speechBubble'),

      codeFileLabel: document.getElementById('codeFileLabel'),
      codeBlock: document.getElementById('codeBlock'),
      runBtn: document.getElementById('runBtn'),
      runBtnLabel: document.getElementById('runBtnLabel'),

      visualizerTitle: document.getElementById('visualizerTitle'),
      visualizerStepPill: document.getElementById('visualizerStepPill'),
      visualizerStage: document.getElementById('visualizerStage'),
      consoleOutput: document.getElementById('consoleOutput'),
      consoleStatus: document.getElementById('consoleStatus'),

      studentInfoForm: document.getElementById('studentInfoForm'),
      studentIdInput: document.getElementById('studentIdInput'),
      studentNameInput: document.getElementById('studentNameInput'),
      departmentInput: document.getElementById('departmentInput'),
      studentIdHint: document.getElementById('studentIdHint'),
      studentNameHint: document.getElementById('studentNameHint'),
      studentMascotImg: document.getElementById('studentMascotImg'),
      studentMascotSpeech: document.getElementById('studentMascotSpeech'),
      startQuizBtn: document.getElementById('startQuizBtn'),

      quizStudentBadge: document.getElementById('quizStudentBadge'),
      quizQuestionsList: document.getElementById('quizQuestionsList'),
      quizAnsweredCount: document.getElementById('quizAnsweredCount'),
      quizResultPanel: document.getElementById('quizResultPanel'),

      commentForm: document.getElementById('commentForm'),
      commentMascotImg: document.getElementById('commentMascotImg'),
      commentMascotSpeech: document.getElementById('commentMascotSpeech'),
      commentStudentSummary: document.getElementById('commentStudentSummary'),
      commentEasyInput: document.getElementById('commentEasyInput'),
      commentImproveInput: document.getElementById('commentImproveInput'),
      submitErrorBox: document.getElementById('submitErrorBox'),
      submitErrorText: document.getElementById('submitErrorText'),
      retrySubmitBtn: document.getElementById('retrySubmitBtn'),
      submitFinalBtn: document.getElementById('submitFinalBtn'),

      completeSummaryBox: document.getElementById('completeSummaryBox'),

      prevBtn: document.getElementById('prevBtn'),
      nextBtn: document.getElementById('nextBtn'),
      gradeQuizBtn: document.getElementById('gradeQuizBtn'),
      toCommentBtn: document.getElementById('toCommentBtn'),
      navCenterHint: document.getElementById('navCenterHint')
    };

    const state = {
      currentView: 'intro', // 'intro' | 'lesson' | 'studentInfo' | 'quiz' | 'comment' | 'complete'
      lessonIdx: 0,
      maxReachedIdx: -1,
      infoUnlocked: false,
      quizUnlocked: false,
      commentUnlocked: false,
      submissionCompleted: false,
      visitedIds: new Set(),
      ranIds: new Set(),
      isAnimating: false,
      isSubmitting: false,
      submissionId: null,
      student: {
        studentId: '',
        studentName: '',
        department: ''
      },
      comments: {
        easy: '',
        improve: ''
      }
    };

    const visualizer = new global.LessonVisualizer({
      codeEl: els.codeBlock,
      stageEl: els.visualizerStage,
      stepPillEl: els.visualizerStepPill,
      consoleEl: els.consoleOutput,
      consoleStatusEl: els.consoleStatus
    });

    const quizManager = new global.QuizManager({
      listEl: els.quizQuestionsList,
      countEl: els.quizAnsweredCount,
      resultPanelEl: els.quizResultPanel,
      onSelectionChange: (info) => {
        if (state.currentView !== 'quiz') return;
        updateQuizFooter(info);
      },
      onProceedToComments: () => {
        if (state.commentUnlocked) {
          goToComment();
        }
      }
    });

    function hideAllViews() {
      els.introView.classList.add('hidden');
      els.lessonView.classList.add('hidden');
      els.studentInfoView.classList.add('hidden');
      els.quizView.classList.add('hidden');
      els.commentView.classList.add('hidden');
      els.completeView.classList.add('hidden');
    }

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function validateStudentInfo() {
      const rawId = els.studentIdInput.value.trim();
      const rawName = els.studentNameInput.value.trim();
      const department = els.departmentInput.value.trim();

      state.student.studentId = rawId;
      state.student.studentName = rawName;
      state.student.department = department;

      const hasIdInput = rawId.length > 0;
      const isIdDigits = /^\d+$/.test(rawId);
      const isNameValid = rawName.length > 0;

      if (hasIdInput && !isIdDigits) {
        els.studentIdInput.classList.add('is-invalid');
        els.studentIdHint.textContent = '학번은 숫자(0~9)로만 이루어져야 합니다. (자리수 제한 없음)';
        els.studentIdHint.classList.add('is-error');
        els.studentMascotImg.src = 'assets/irumae.png';
        els.studentMascotSpeech.textContent = '학번 칸에는 숫자만 입력해야 해! 문자가 섞여 있지 않은지 확인해 볼래?';
      } else {
        els.studentIdInput.classList.remove('is-invalid');
        els.studentIdHint.textContent = '숫자(0~9)로만 이루어져야 합니다.';
        els.studentIdHint.classList.remove('is-error');
        els.studentMascotImg.src = 'assets/irumae.png';
        els.studentMascotSpeech.textContent =
          '퀴즈를 풀기 전에 학번과 이름을 입력해 줘! 둘 다 입력해야 퀴즈 시작하기 버튼이 열려.';
      }

      const allValid = isIdDigits && isNameValid && department.length > 0;
      els.startQuizBtn.disabled = !allValid;
      return allValid;
    }

    function updateCommentSubmitState() {
      const easy = els.commentEasyInput.value.trim();
      const improve = els.commentImproveInput.value.trim();
      state.comments.easy = els.commentEasyInput.value;
      state.comments.improve = els.commentImproveInput.value;

      const ready = easy.length > 0 && improve.length > 0;
      els.submitFinalBtn.disabled = !ready || state.isSubmitting || state.submissionCompleted;
    }

    function updateQuizFooter(info) {
      els.nextBtn.classList.add('hidden');
      if (info.submitted) {
        els.gradeQuizBtn.classList.add('hidden');
        els.toCommentBtn.classList.remove('hidden');
        els.navCenterHint.textContent =
          '채점이 완료되었습니다! 문항별 결과를 확인한 뒤 코멘트 입력으로 이동해 주세요.';
      } else {
        els.toCommentBtn.classList.add('hidden');
        els.gradeQuizBtn.classList.remove('hidden');
        els.gradeQuizBtn.disabled = !info.allAnswered;
        if (info.allAnswered) {
          els.navCenterHint.textContent = '5문항을 모두 선택했어요. 채점하기를 눌러 점수를 확인하세요!';
        } else {
          const left = info.totalQuestions - info.answeredCount;
          els.navCenterHint.textContent = `아직 ${left}문항이 남았어요. 모든 답을 선택해야 채점할 수 있습니다.`;
        }
      }
    }

    function renderStepPills() {
      const lockedAfterComplete = state.submissionCompleted;

      const lessonPills = lessons
        .map((lesson, idx) => {
          const isActive = state.currentView === 'lesson' && state.lessonIdx === idx;
          const isVisited = idx <= state.maxReachedIdx;
          const isRan = state.ranIds.has(lesson.id);
          const locked = lockedAfterComplete || idx > state.maxReachedIdx;

          return `
            <button
              type="button"
              class="step-pill ${isActive ? 'is-active' : ''} ${isVisited ? 'is-visited' : ''} ${
            isRan ? 'is-ran' : ''
          }"
              data-step-idx="${idx}"
              ${locked ? 'disabled' : ''}
              title="${lesson.id}. ${lesson.shortLabel}"
            >
              <span class="pill-num">${lesson.id}</span>
              <span class="pill-name">${lesson.shortLabel}</span>
            </button>
          `;
        })
        .join('');

      const infoActive = state.currentView === 'studentInfo';
      const infoLocked = lockedAfterComplete || !state.infoUnlocked;
      const infoPill = `
        <button
          type="button"
          class="step-pill ${infoActive ? 'is-active' : ''} ${
        state.infoUnlocked ? 'is-visited' : 'is-locked'
      }"
          id="infoStepPill"
          ${infoLocked ? 'disabled' : ''}
          title="학번·이름 입력"
        >
          <span class="pill-num">ID</span>
          <span class="pill-name">정보</span>
        </button>
      `;

      const quizActive = state.currentView === 'quiz';
      const quizLocked = lockedAfterComplete || !state.quizUnlocked;
      const quizPill = `
        <button
          type="button"
          class="step-pill step-pill-quiz ${quizActive ? 'is-active' : ''} ${
        state.quizUnlocked ? 'is-visited' : 'is-locked'
      }"
          id="quizStepPill"
          ${quizLocked ? 'disabled' : ''}
          title="${
            state.quizUnlocked
              ? '최종 퀴즈 5문항'
              : '8개 개념 학습과 학번·이름 입력을 마친 뒤에 열립니다'
          }"
        >
          <span class="pill-num">Q</span>
          <span class="pill-name">퀴즈</span>
        </button>
      `;

      const commentActive = state.currentView === 'comment';
      const commentLocked = lockedAfterComplete || !state.commentUnlocked;
      const commentPill = `
        <button
          type="button"
          class="step-pill ${commentActive ? 'is-active' : ''} ${
        state.commentUnlocked ? 'is-visited' : 'is-locked'
      }"
          id="commentStepPill"
          ${commentLocked ? 'disabled' : ''}
          title="학습 코멘트 입력"
        >
          <span class="pill-num">C</span>
          <span class="pill-name">소감</span>
        </button>
      `;

      els.stepPills.innerHTML = lessonPills + infoPill + quizPill + commentPill;

      if (!lockedAfterComplete) {
        els.stepPills.querySelectorAll('[data-step-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.stepIdx);
            if (idx <= state.maxReachedIdx) {
              goToLesson(idx);
            }
          });
        });

        const iPill = document.getElementById('infoStepPill');
        if (iPill && state.infoUnlocked) {
          iPill.addEventListener('click', () => goToStudentInfo());
        }

        const qPill = document.getElementById('quizStepPill');
        if (qPill && state.quizUnlocked) {
          qPill.addEventListener('click', () => goToQuiz());
        }

        const cPill = document.getElementById('commentStepPill');
        if (cPill && state.commentUnlocked) {
          cPill.addEventListener('click', () => goToComment());
        }
      }
    }

    function renderProgress() {
      const totalSteps = lessons.length + 3; // 8 개념 + 정보 입력 + 퀴즈 + 코멘트
      let currentStepNum = 0;
      let labelText = '';

      if (state.currentView === 'intro') {
        currentStepNum = 0;
        labelText = `개념 0 / ${lessons.length} · 학습 안내`;
        els.stageBadge.textContent = '학습 안내';
        els.stageBadge.classList.toggle('is-quiz', false);
      } else if (state.currentView === 'studentInfo') {
        currentStepNum = lessons.length + 1;
        labelText = '퀴즈 준비 · 학번·이름 입력';
        els.stageBadge.textContent = '정보 입력';
        els.stageBadge.classList.toggle('is-quiz', true);
      } else if (state.currentView === 'quiz') {
        currentStepNum = lessons.length + 2;
        labelText = '최종 퀴즈 · 5문항';
        els.stageBadge.textContent = quizManager.submitted ? '채점 완료' : '퀴즈 진행';
        els.stageBadge.classList.toggle('is-quiz', true);
      } else if (state.currentView === 'comment') {
        currentStepNum = lessons.length + 3;
        labelText = '학습 소감 · 코멘트 입력';
        els.stageBadge.textContent = '코멘트 입력';
        els.stageBadge.classList.toggle('is-quiz', true);
      } else if (state.currentView === 'complete') {
        currentStepNum = totalSteps;
        labelText = '학습 및 퀴즈 제출 완료';
        els.stageBadge.textContent = '제출 완료';
        els.stageBadge.classList.toggle('is-quiz', false);
      } else {
        currentStepNum = state.lessonIdx + 1;
        const lesson = lessons[state.lessonIdx];
        labelText = `개념 ${lesson.id} / ${lessons.length} · ${lesson.shortLabel}`;
        els.stageBadge.textContent = '개념 학습';
        els.stageBadge.classList.toggle('is-quiz', false);
      }

      const percent = Math.round((currentStepNum / totalSteps) * 100);
      els.progressLabel.textContent = labelText;
      els.progressPercent.textContent = `${percent}%`;
      els.progressFill.style.width = `${percent}%`;
      els.progressTrack.setAttribute('aria-valuenow', String(percent));

      renderStepPills();
    }

    function goToIntro(shouldScroll = true) {
      visualizer.stop();
      state.currentView = 'intro';
      state.isAnimating = false;

      hideAllViews();
      els.introView.classList.remove('hidden');
      els.bottomNav.classList.add('hidden');

      renderProgress();
      if (shouldScroll) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }

    function renderLessonScreen() {
      const lesson = lessons[state.lessonIdx];
      state.isAnimating = false;
      els.runBtn.disabled = false;
      els.runBtnLabel.textContent = state.ranIds.has(lesson.id) ? '다시 실행해 보기' : '실행해 보기';

      hideAllViews();
      els.lessonView.classList.remove('hidden');
      els.bottomNav.classList.remove('hidden');

      els.conceptCategory.textContent = lesson.category;
      els.conceptNumber.textContent = `${String(lesson.id).padStart(2, '0')} / ${String(
        lessons.length
      ).padStart(2, '0')}`;
      els.conceptTitle.textContent = lesson.title;
      els.conceptDesc.textContent = lesson.description;
      els.keyPointText.textContent = lesson.keyPoint;

      els.mascotImg.src = lesson.mascotPose;
      els.mascotSpeech.textContent = lesson.speechBefore;
      els.mascotAvatarWrap.classList.remove('is-cheering');

      els.codeFileLabel.textContent = lesson.fileName;
      els.visualizerTitle.textContent = lesson.visualizerTitle;

      visualizer.resetForLesson(lesson);

      // 하단 네비게이션 상태 (첫 개념에서도 이전 개념으로 소개 화면 복귀 가능)
      els.prevBtn.disabled = false;
      els.prevBtn.textContent = '← 이전 개념';

      els.gradeQuizBtn.classList.add('hidden');
      els.toCommentBtn.classList.add('hidden');
      els.nextBtn.classList.remove('hidden');

      const isLastLesson = state.lessonIdx === lessons.length - 1;
      els.nextBtn.textContent = isLastLesson ? '학번·이름 입력하기 →' : '다음 개념 →';
      els.nextBtn.classList.toggle('is-ready-glow', state.ranIds.has(lesson.id));

      els.navCenterHint.textContent = state.ranIds.has(lesson.id)
        ? '실행 과정을 확인했어요! 다음 개념으로 이동하거나 다시 실행해 볼 수 있습니다.'
        : '실행해 보기를 눌러 값의 흐름을 직접 확인해 보세요!';

      renderProgress();
    }

    function goToLesson(idx) {
      if (state.submissionCompleted) return;
      visualizer.stop();
      state.currentView = 'lesson';
      state.lessonIdx = idx;
      if (idx > state.maxReachedIdx) {
        state.maxReachedIdx = idx;
      }
      state.visitedIds.add(lessons[idx].id);
      renderLessonScreen();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goToStudentInfo() {
      if (state.submissionCompleted) return;
      visualizer.stop();
      state.currentView = 'studentInfo';
      state.infoUnlocked = true;

      hideAllViews();
      els.studentInfoView.classList.remove('hidden');
      els.bottomNav.classList.remove('hidden');

      els.studentIdInput.value = state.student.studentId;
      els.studentNameInput.value = state.student.studentName;
      els.departmentInput.value = state.student.department;
      validateStudentInfo();

      els.prevBtn.disabled = false;
      els.prevBtn.textContent = '← 마지막 개념으로';
      els.nextBtn.classList.add('hidden');
      els.gradeQuizBtn.classList.add('hidden');
      els.toCommentBtn.classList.add('hidden');
      els.navCenterHint.textContent = '학번(숫자만)과 이름을 모두 입력하면 퀴즈를 시작할 수 있습니다.';

      renderProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goToQuiz() {
      if (!state.quizUnlocked || state.submissionCompleted) return;
      visualizer.stop();
      state.currentView = 'quiz';

      hideAllViews();
      els.quizView.classList.remove('hidden');
      els.bottomNav.classList.remove('hidden');

      els.quizStudentBadge.textContent = `${state.student.studentId} · ${state.student.studentName}`;

      els.prevBtn.disabled = false;
      els.prevBtn.textContent = '← 학번·이름 수정';

      if (!quizManager.listEl.children.length) {
        quizManager.render();
      }
      updateQuizFooter({
        answeredCount: quizManager.getAnsweredCount(),
        totalQuestions: quizManager.getTotalQuestions(),
        allAnswered: quizManager.isAllAnswered(),
        submitted: quizManager.submitted
      });

      renderProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goToComment() {
      if (!state.commentUnlocked || !quizManager.submitted || state.submissionCompleted) return;
      visualizer.stop();
      state.currentView = 'comment';

      hideAllViews();
      els.commentView.classList.remove('hidden');
      els.bottomNav.classList.remove('hidden');

      const grading = quizManager.getGradingResult();
      els.commentStudentSummary.textContent = `${state.student.studentId} · ${state.student.studentName} · 총점 ${grading.score}점 (${grading.correctCount}/${grading.totalQuestions})`;

      els.commentEasyInput.value = state.comments.easy;
      els.commentImproveInput.value = state.comments.improve;
      updateCommentSubmitState();

      els.prevBtn.disabled = false;
      els.prevBtn.textContent = '← 퀴즈 결과 보기';
      els.nextBtn.classList.add('hidden');
      els.gradeQuizBtn.classList.add('hidden');
      els.toCommentBtn.classList.add('hidden');
      els.navCenterHint.textContent =
        '두 코멘트를 모두 입력한 뒤 결과 제출하기를 누르면 구글 시트에 저장됩니다.';

      renderProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goToComplete(result) {
      visualizer.stop();
      state.currentView = 'complete';

      hideAllViews();
      els.completeView.classList.remove('hidden');
      els.bottomNav.classList.add('hidden');

      const formattedTime = result.submittedAt
        ? new Date(result.submittedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })
        : new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

      els.completeSummaryBox.innerHTML = `
        <div class="complete-summary-row">
          <span>학번 / 이름</span>
          <strong>${escapeHtml(state.student.studentId)} · ${escapeHtml(state.student.studentName)}</strong>
        </div>
        <div class="complete-summary-row">
          <span>퀴즈 점수</span>
          <strong>${escapeHtml(String(result.score))}점 (${escapeHtml(String(result.correctCount))} / ${escapeHtml(String(result.totalQuestions))}문항 정답)</strong>
        </div>
        <div class="complete-summary-row">
          <span>제출 시각</span>
          <strong>${escapeHtml(formattedTime)}</strong>
        </div>
      `;

      renderProgress();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function setSubmittingUi(isSubmitting) {
      state.isSubmitting = isSubmitting;
      els.submitFinalBtn.disabled =
        isSubmitting ||
        state.submissionCompleted ||
        !els.commentEasyInput.value.trim() ||
        !els.commentImproveInput.value.trim();
      els.submitFinalBtn.textContent = isSubmitting ? '저장 중...' : '결과 제출하기';
      els.retrySubmitBtn.disabled = isSubmitting;
      els.prevBtn.disabled = isSubmitting;
      els.commentEasyInput.disabled = isSubmitting;
      els.commentImproveInput.disabled = isSubmitting;
    }

    async function handleFinalSubmit() {
      if (state.isSubmitting || state.submissionCompleted) return;
      if (!quizManager.submitted) return;

      const easy = els.commentEasyInput.value.trim();
      const improve = els.commentImproveInput.value.trim();
      if (!easy || !improve) {
        updateCommentSubmitState();
        return;
      }

      if (!state.submissionId) {
        state.submissionId = global.generateSubmissionId();
      }

      els.submitErrorBox.classList.add('hidden');
      setSubmittingUi(true);

      const payload = {
        submissionId: state.submissionId,
        studentId: state.student.studentId,
        studentName: state.student.studentName,
        department: state.student.department,
        selectedAnswers: quizManager.getSelectedAnswersMap(),
        commentEasy: easy,
        commentImprove: improve,
        completedConceptIds: Array.from(state.visitedIds)
      };

      const result = await global.QuizSheetStore.submitLearningResponse(payload);

      if (result.ok) {
        state.submissionCompleted = true;
        setSubmittingUi(false);
        goToComplete(result);
        return;
      }

      setSubmittingUi(false);
      els.commentMascotImg.src = 'assets/irumae.png';
      els.commentMascotSpeech.textContent =
        '앗, 저장 중에 문제가 발생했어! 아래 오류 안내를 확인하고 다시 제출하기를 눌러 줘.';
      els.submitErrorText.textContent =
        result.error || '구글 시트에 저장하지 못했습니다. 잠시 후 다시 제출해 주세요.';
      els.submitErrorBox.classList.remove('hidden');
      els.submitErrorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // 이벤트 연결
    els.startLearningBtn.addEventListener('click', () => {
      goToLesson(0);
    });

    els.runBtn.addEventListener('click', () => {
      if (state.currentView !== 'lesson') return;
      const lesson = lessons[state.lessonIdx];
      state.isAnimating = true;
      els.runBtn.disabled = true;
      els.runBtnLabel.textContent = '실행 중...';

      visualizer.run(lesson, () => {
        state.isAnimating = false;
        state.ranIds.add(lesson.id);
        els.runBtn.disabled = false;
        els.runBtnLabel.textContent = '다시 실행해 보기';
        els.mascotImg.src = lesson.mascotPoseAfter || 'assets/irumae.png';
        els.mascotSpeech.textContent = lesson.speechAfter;
        els.mascotAvatarWrap.classList.remove('is-cheering');
        void els.mascotAvatarWrap.offsetWidth;
        els.mascotAvatarWrap.classList.add('is-cheering');
        els.nextBtn.classList.add('is-ready-glow');
        els.navCenterHint.textContent =
          '잘했어요! 다음 개념 버튼으로 이동하거나 다시 실행해 볼 수 있습니다.';
        renderStepPills();
      });
    });

    els.prevBtn.addEventListener('click', () => {
      if (state.isSubmitting || state.submissionCompleted) return;
      if (state.currentView === 'comment') {
        goToQuiz();
      } else if (state.currentView === 'quiz') {
        goToStudentInfo();
      } else if (state.currentView === 'studentInfo') {
        goToLesson(lessons.length - 1);
      } else if (state.currentView === 'lesson') {
        if (state.lessonIdx > 0) {
          goToLesson(state.lessonIdx - 1);
        } else {
          goToIntro();
        }
      }
    });

    els.nextBtn.addEventListener('click', () => {
      if (state.currentView !== 'lesson') return;
      if (state.lessonIdx < lessons.length - 1) {
        goToLesson(state.lessonIdx + 1);
      } else {
        state.infoUnlocked = true;
        goToStudentInfo();
      }
    });

    els.studentIdInput.addEventListener('input', validateStudentInfo);
    els.studentNameInput.addEventListener('input', validateStudentInfo);
    els.departmentInput.addEventListener('input', validateStudentInfo);
    els.studentInfoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateStudentInfo()) return;
      state.quizUnlocked = true;
      goToQuiz();
    });

    els.gradeQuizBtn.addEventListener('click', () => {
      if (!quizManager.isAllAnswered()) return;
      quizManager.grade();
      if (!state.submissionId) {
        state.submissionId = global.generateSubmissionId();
      }
      state.commentUnlocked = true;
      updateQuizFooter({
        answeredCount: quizManager.getAnsweredCount(),
        totalQuestions: quizManager.getTotalQuestions(),
        allAnswered: quizManager.isAllAnswered(),
        submitted: quizManager.submitted
      });
      renderProgress();
    });

    els.toCommentBtn.addEventListener('click', () => {
      if (state.commentUnlocked && quizManager.submitted) {
        goToComment();
      }
    });

    els.commentEasyInput.addEventListener('input', updateCommentSubmitState);
    els.commentImproveInput.addEventListener('input', updateCommentSubmitState);
    els.commentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleFinalSubmit();
    });
    els.retrySubmitBtn.addEventListener('click', () => {
      handleFinalSubmit();
    });

    // 초기 시작 소개 화면 렌더링
    goToIntro(false);
  });
})(window);
