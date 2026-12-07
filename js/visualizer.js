(function (global) {
  'use strict';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * 초보자가 읽기 좋은 파이썬 구문 강조 토크나이저
   */
  function highlightPythonLine(line) {
    if (!line) return '&nbsp;';

    const tokenRegex =
      /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:def|return|for|in)\b|\bprint\b|\b\d+(?:\.\d+)?\b|\.[A-Za-z_]\w*)/g;

    let result = '';
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        result += escapeHtml(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('"') || token.startsWith("'")) {
        result += `<span class="tok-str">${escapeHtml(token)}</span>`;
      } else if (/^(def|return|for|in)$/.test(token)) {
        result += `<span class="tok-kw">${escapeHtml(token)}</span>`;
      } else if (token === 'print') {
        result += `<span class="tok-builtin">${escapeHtml(token)}</span>`;
      } else if (/^\d/.test(token)) {
        result += `<span class="tok-num">${escapeHtml(token)}</span>`;
      } else if (token.startsWith('.')) {
        result += `<span class="tok-method">${escapeHtml(token)}</span>`;
      } else {
        result += escapeHtml(token);
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      result += escapeHtml(line.slice(lastIndex));
    }

    // def 바로 뒤 함수 이름 강조
    result = result.replace(
      /(<span class="tok-kw">def<\/span>\s+)([A-Za-z_]\w*)/,
      '$1<span class="tok-fn">$2</span>'
    );

    return result;
  }

  function renderCodeBlock(container, codeLines) {
    container.innerHTML = codeLines
      .map((line, idx) => {
        const num = idx + 1;
        return `
          <div class="code-line" data-line="${idx}">
            <span class="line-num">${num}</span>
            <span class="line-code">${highlightPythonLine(line)}</span>
          </div>
        `;
      })
      .join('');
  }

  function setActiveLines(container, lineIndices) {
    const lines = container.querySelectorAll('.code-line');
    lines.forEach((el) => {
      const idx = Number(el.dataset.line);
      el.classList.toggle('is-active', lineIndices.includes(idx));
    });
  }

  function buildInitialMarkup(lesson) {
    const d = lesson.vizData;
    switch (lesson.vizType) {
      case 'definition':
        return `
          <div class="viz-flow viz-definition">
            <div class="viz-node viz-box" id="vizDefBox">
              <div class="viz-node-label">함수 설계도</div>
              <div class="viz-fn-sig">def <strong>${escapeHtml(d.funcName)}()</strong></div>
              <div class="viz-fn-body">${escapeHtml(d.bodyText)}</div>
              <div class="viz-status-tag" id="vizDefStatus">등록 전</div>
            </div>
            <div class="viz-arrow" id="vizDefArrow">➜</div>
            <div class="viz-node viz-output-check" id="vizDefOut">
              <div class="viz-node-label">화면 출력</div>
              <div class="viz-muted-msg" id="vizDefOutText">아직 호출되지 않음</div>
            </div>
          </div>
        `;

      case 'call':
        return `
          <div class="viz-flow viz-call">
            <div class="viz-node viz-caller" id="vizCaller">
              <div class="viz-node-label">1. 호출하기</div>
              <div class="viz-code-pill">${escapeHtml(d.callExpr)}</div>
            </div>
            <div class="viz-arrow" id="vizCallArrow1">➜</div>
            <div class="viz-node viz-box" id="vizCallBox">
              <div class="viz-node-label">2. 함수 실행</div>
              <div class="viz-fn-sig">${escapeHtml(d.funcName)}()</div>
              <div class="viz-fn-body">${escapeHtml(d.bodyText)}</div>
            </div>
            <div class="viz-arrow" id="vizCallArrow2">➜</div>
            <div class="viz-node viz-result-node" id="vizCallResult">
              <div class="viz-node-label">3. 출력 결과</div>
              <div class="viz-result-pill" id="vizCallResultText">대기 중</div>
            </div>
          </div>
        `;

      case 'params':
        return `
          <div class="viz-flow viz-params">
            <div class="viz-col">
              <div class="viz-node-label">호출 시 전달하는 값 (인수)</div>
              <div class="viz-chip-stack">
                ${d.args
                  .map(
                    (a, i) => `
                  <div class="viz-arg-chip" id="vizArg${i}">
                    <span class="chip-tag">${escapeHtml(a.type)}</span>
                    <strong class="chip-val">${escapeHtml(a.value)}</strong>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
            <div class="viz-arrow-col" id="vizParamArrow">
              <span>➜</span>
              <span>➜</span>
            </div>
            <div class="viz-node viz-box viz-fn-slots" id="vizParamBox">
              <div class="viz-node-label">함수 안 매개변수 상자 (${escapeHtml(d.funcName)})</div>
              <div class="viz-slot-row">
                ${d.params
                  .map(
                    (p, i) => `
                  <div class="viz-slot" id="vizSlot${i}">
                    <span class="slot-name">${escapeHtml(p.name)}</span>
                    <span class="slot-val" id="vizSlotVal${i}">?</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
              <div class="viz-compute-bar" id="vizComputeBar">${escapeHtml(d.computeText)}</div>
            </div>
          </div>
        `;

      case 'returnPair':
        return `
          <div class="viz-flow viz-return-pair">
            <div class="viz-col">
              <div class="viz-node-label">인수 <span class="type-pill ${d.typeBadgeClass}">${escapeHtml(d.typeTag)}</span></div>
              <div class="viz-chip-stack">
                ${d.args
                  .map(
                    (val, i) => `
                  <div class="viz-arg-chip" id="vizArg${i}">
                    <strong class="chip-val">${escapeHtml(val)}</strong>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
            <div class="viz-arrow" id="vizPairArrow1">➜</div>
            <div class="viz-node viz-box" id="vizPairBox">
              <div class="viz-node-label">${escapeHtml(d.funcName)}(a, b)</div>
              <div class="viz-slot-row">
                ${d.params
                  .map(
                    (name, i) => `
                  <div class="viz-slot" id="vizSlot${i}">
                    <span class="slot-name">${escapeHtml(name)}</span>
                    <span class="slot-val" id="vizSlotVal${i}">?</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
              <div class="viz-compute-bar" id="vizPairExpr">return ${escapeHtml(d.expression)}</div>
            </div>
            <div class="viz-arrow" id="vizPairArrow2">➜</div>
            <div class="viz-node viz-result-node" id="vizPairReturn">
              <div class="viz-node-label">반환 후 print()</div>
              <div class="viz-result-pill" id="vizPairReturnVal">?</div>
            </div>
          </div>
        `;

      case 'string':
        return `
          <div class="viz-flow viz-string">
            <div class="viz-col">
              <div class="viz-node-label">인수 <span class="type-pill badge-str">${escapeHtml(d.typeTag)}</span></div>
              <div class="viz-arg-chip viz-str-chip" id="vizStrArg">
                <strong class="chip-val">${escapeHtml(d.argValue)}</strong>
              </div>
            </div>
            <div class="viz-arrow" id="vizStrArrow">➜</div>
            <div class="viz-node viz-box" id="vizStrBox">
              <div class="viz-node-label">매개변수</div>
              <div class="viz-slot" id="vizStrSlot">
                <span class="slot-name">${escapeHtml(d.paramName)}</span>
                <span class="slot-val" id="vizStrSlotVal">?</span>
              </div>
            </div>
            <div class="viz-arrow" id="vizStrArrow2">➜</div>
            <div class="viz-node viz-result-node" id="vizStrOut">
              <div class="viz-node-label">print(message)</div>
              <div class="viz-result-pill" id="vizStrOutVal">대기 중</div>
            </div>
          </div>
        `;

      case 'listLoop':
        return `
          <div class="viz-flow viz-list">
            <div class="viz-col">
              <div class="viz-node-label">인수 <span class="type-pill badge-list">리스트 (list)</span></div>
              <div class="viz-package" id="vizListPkg">
                ${d.items
                  .map(
                    (item, i) => `
                  <span class="pkg-item" id="vizListPkgItem${i}">${escapeHtml(item)}</span>
                `
                  )
                  .join('')}
              </div>
            </div>
            <div class="viz-arrow" id="vizListArrow">➜</div>
            <div class="viz-node viz-box viz-loop-box" id="vizListBox">
              <div class="viz-node-label">매개변수: <strong>${escapeHtml(d.paramName)}</strong></div>
              <div class="viz-package is-inside" id="vizListInside">
                ${d.items
                  .map(
                    (item, i) => `
                  <span class="pkg-item" id="vizListInsideItem${i}">${escapeHtml(item)}</span>
                `
                  )
                  .join('')}
              </div>
              <div class="viz-loop-cursor" id="vizListCursor">
                for <code>${escapeHtml(d.loopVar)}</code> = <strong id="vizListCurrent">대기 중</strong>
              </div>
            </div>
          </div>
        `;

      case 'dictLoop':
        return `
          <div class="viz-flow viz-dict">
            <div class="viz-col">
              <div class="viz-node-label">인수 <span class="type-pill badge-dict">딕셔너리 (dict)</span></div>
              <div class="viz-dict-pkg" id="vizDictPkg">
                ${d.pairs
                  .map(
                    (p, i) => `
                  <div class="dict-pair" id="vizDictPkgPair${i}">
                    <span class="dict-k">${escapeHtml(p.key)}</span>
                    <span class="dict-sep">:</span>
                    <span class="dict-v">${escapeHtml(p.val)}</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
            </div>
            <div class="viz-arrow" id="vizDictArrow">➜</div>
            <div class="viz-node viz-box viz-loop-box" id="vizDictBox">
              <div class="viz-node-label">매개변수: <strong>${escapeHtml(d.paramName)}</strong> (.items())</div>
              <div class="viz-dict-pkg is-inside" id="vizDictInside">
                ${d.pairs
                  .map(
                    (p, i) => `
                  <div class="dict-pair" id="vizDictInsidePair${i}">
                    <span class="dict-k">${escapeHtml(p.key)}</span>
                    <span class="dict-sep">:</span>
                    <span class="dict-v">${escapeHtml(p.val)}</span>
                  </div>
                `
                  )
                  .join('')}
              </div>
              <div class="viz-loop-cursor" id="vizDictCursor">
                time=<strong id="vizDictKey">?</strong>, temperature=<strong id="vizDictVal">?</strong>
              </div>
            </div>
          </div>
        `;

      default:
        return '';
    }
  }

  class LessonVisualizer {
    constructor({ codeEl, stageEl, stepPillEl, consoleEl, consoleStatusEl }) {
      this.codeEl = codeEl;
      this.stageEl = stageEl;
      this.stepPillEl = stepPillEl;
      this.consoleEl = consoleEl;
      this.consoleStatusEl = consoleStatusEl;
      this.timers = [];
    }

    stop() {
      this.timers.forEach((id) => clearTimeout(id));
      this.timers = [];
    }

    schedule(delayMs, fn) {
      const id = setTimeout(fn, delayMs);
      this.timers.push(id);
    }

    resetForLesson(lesson) {
      this.stop();
      renderCodeBlock(this.codeEl, lesson.code);
      setActiveLines(this.codeEl, []);
      this.stageEl.innerHTML = buildInitialMarkup(lesson);
      this.stepPillEl.textContent = '실행 대기';
      this.stepPillEl.classList.remove('is-running', 'is-done');
      this.consoleStatusEl.textContent = '대기 중';
      this.consoleStatusEl.classList.remove('is-done', 'is-empty');
      this.consoleEl.innerHTML =
        '<code class="console-placeholder">▶ 실행해 보기 버튼을 누르면 결과가 표시됩니다.</code>';
    }

    run(lesson, onComplete) {
      this.resetForLesson(lesson);
      this.stepPillEl.textContent = '실행 중...';
      this.stepPillEl.classList.add('is-running');
      this.consoleStatusEl.textContent = '실행 중...';

      const finish = (statusText, isEmptyOutput) => {
        this.stepPillEl.textContent = '실행 완료';
        this.stepPillEl.classList.remove('is-running');
        this.stepPillEl.classList.add('is-done');
        this.consoleStatusEl.textContent = statusText;
        this.consoleStatusEl.classList.toggle('is-done', !isEmptyOutput);
        this.consoleStatusEl.classList.toggle('is-empty', Boolean(isEmptyOutput));
        if (typeof onComplete === 'function') {
          onComplete();
        }
      };

      const renderConsoleLines = (lines) => {
        if (!lines.length) {
          this.consoleEl.innerHTML = `<code class="console-empty">${escapeHtml(
            lesson.emptyOutputText || '(출력 없음)'
          )}</code>`;
          return;
        }
        this.consoleEl.innerHTML = lines
          .map((line) => `<div class="console-line">${escapeHtml(line)}</div>`)
          .join('');
      };

      const d = lesson.vizData;

      switch (lesson.vizType) {
        case 'definition': {
          this.schedule(150, () => {
            setActiveLines(this.codeEl, [0, 1]);
            document.getElementById('vizDefBox')?.classList.add('is-lit');
            const st = document.getElementById('vizDefStatus');
            if (st) {
              st.textContent = '함수 상자 등록 완료!';
              st.classList.add('is-lit');
            }
          });
          this.schedule(900, () => {
            document.getElementById('vizDefArrow')?.classList.add('is-lit');
            document.getElementById('vizDefOut')?.classList.add('is-lit');
            const outText = document.getElementById('vizDefOutText');
            if (outText) outText.textContent = '호출이 없어 출력되지 않음';
            renderConsoleLines([]);
            finish('출력 없음', true);
          });
          break;
        }

        case 'call': {
          this.schedule(150, () => {
            setActiveLines(this.codeEl, [3]);
            document.getElementById('vizCaller')?.classList.add('is-lit');
          });
          this.schedule(750, () => {
            setActiveLines(this.codeEl, [0, 1]);
            document.getElementById('vizCallArrow1')?.classList.add('is-lit');
            document.getElementById('vizCallBox')?.classList.add('is-lit');
          });
          this.schedule(1450, () => {
            setActiveLines(this.codeEl, [1]);
            document.getElementById('vizCallArrow2')?.classList.add('is-lit');
            document.getElementById('vizCallResult')?.classList.add('is-lit');
            const rt = document.getElementById('vizCallResultText');
            if (rt) rt.textContent = d.resultText;
            renderConsoleLines(lesson.outputLines);
            finish('출력 완료', false);
          });
          break;
        }

        case 'params': {
          this.schedule(150, () => {
            setActiveLines(this.codeEl, [4]);
            document.getElementById('vizArg0')?.classList.add('is-lit');
            document.getElementById('vizArg1')?.classList.add('is-lit');
          });
          this.schedule(800, () => {
            setActiveLines(this.codeEl, [0]);
            document.getElementById('vizParamArrow')?.classList.add('is-lit');
            document.getElementById('vizParamBox')?.classList.add('is-lit');
            d.args.forEach((a, i) => {
              document.getElementById(`vizSlot${i}`)?.classList.add('is-filled');
              const valEl = document.getElementById(`vizSlotVal${i}`);
              if (valEl) valEl.textContent = a.value;
            });
          });
          this.schedule(1500, () => {
            setActiveLines(this.codeEl, [1]);
            document.getElementById('vizComputeBar')?.classList.add('is-lit');
          });
          this.schedule(2150, () => {
            setActiveLines(this.codeEl, [2]);
            renderConsoleLines(lesson.outputLines);
            finish('출력 완료', false);
          });
          break;
        }

        case 'returnPair': {
          this.schedule(150, () => {
            setActiveLines(this.codeEl, [3]);
            document.getElementById('vizArg0')?.classList.add('is-lit');
            document.getElementById('vizArg1')?.classList.add('is-lit');
          });
          this.schedule(800, () => {
            setActiveLines(this.codeEl, [0]);
            document.getElementById('vizPairArrow1')?.classList.add('is-lit');
            document.getElementById('vizPairBox')?.classList.add('is-lit');
            d.args.forEach((val, i) => {
              document.getElementById(`vizSlot${i}`)?.classList.add('is-filled');
              const valEl = document.getElementById(`vizSlotVal${i}`);
              if (valEl) valEl.textContent = val;
            });
          });
          this.schedule(1500, () => {
            setActiveLines(this.codeEl, [1]);
            document.getElementById('vizPairExpr')?.classList.add('is-lit');
          });
          this.schedule(2150, () => {
            setActiveLines(this.codeEl, [3]);
            document.getElementById('vizPairArrow2')?.classList.add('is-lit');
            document.getElementById('vizPairReturn')?.classList.add('is-lit');
            const rv = document.getElementById('vizPairReturnVal');
            if (rv) rv.textContent = d.returnVal;
            renderConsoleLines(lesson.outputLines);
            finish('출력 완료', false);
          });
          break;
        }

        case 'string': {
          this.schedule(150, () => {
            setActiveLines(this.codeEl, [3]);
            document.getElementById('vizStrArg')?.classList.add('is-lit');
          });
          this.schedule(800, () => {
            setActiveLines(this.codeEl, [0]);
            document.getElementById('vizStrArrow')?.classList.add('is-lit');
            document.getElementById('vizStrBox')?.classList.add('is-lit');
            document.getElementById('vizStrSlot')?.classList.add('is-filled');
            const sv = document.getElementById('vizStrSlotVal');
            if (sv) sv.textContent = d.argValue;
          });
          this.schedule(1500, () => {
            setActiveLines(this.codeEl, [1]);
            document.getElementById('vizStrArrow2')?.classList.add('is-lit');
            document.getElementById('vizStrOut')?.classList.add('is-lit');
            const ov = document.getElementById('vizStrOutVal');
            if (ov) ov.textContent = d.outputText;
            renderConsoleLines(lesson.outputLines);
            finish('출력 완료', false);
          });
          break;
        }

        case 'listLoop': {
          this.schedule(150, () => {
            setActiveLines(this.codeEl, [4]);
            document.getElementById('vizListPkg')?.classList.add('is-lit');
          });
          this.schedule(800, () => {
            setActiveLines(this.codeEl, [0]);
            document.getElementById('vizListArrow')?.classList.add('is-lit');
            document.getElementById('vizListBox')?.classList.add('is-lit');
            document.getElementById('vizListInside')?.classList.add('is-lit');
          });
          const printed = [];
          d.items.forEach((item, idx) => {
            this.schedule(1450 + idx * 650, () => {
              setActiveLines(this.codeEl, [1, 2]);
              d.items.forEach((_, j) => {
                document
                  .getElementById(`vizListInsideItem${j}`)
                  ?.classList.toggle('is-current', j === idx);
              });
              const cur = document.getElementById('vizListCurrent');
              if (cur) cur.textContent = item;
              document.getElementById('vizListCursor')?.classList.add('is-lit');
              printed.push(item);
              renderConsoleLines(printed);
              if (idx === d.items.length - 1) {
                finish('출력 완료', false);
              }
            });
          });
          break;
        }

        case 'dictLoop': {
          this.schedule(150, () => {
            setActiveLines(this.codeEl, [4]);
            document.getElementById('vizDictPkg')?.classList.add('is-lit');
          });
          this.schedule(800, () => {
            setActiveLines(this.codeEl, [0]);
            document.getElementById('vizDictArrow')?.classList.add('is-lit');
            document.getElementById('vizDictBox')?.classList.add('is-lit');
            document.getElementById('vizDictInside')?.classList.add('is-lit');
          });
          const printed = [];
          d.pairs.forEach((pair, idx) => {
            this.schedule(1450 + idx * 700, () => {
              setActiveLines(this.codeEl, [1, 2]);
              d.pairs.forEach((_, j) => {
                document
                  .getElementById(`vizDictInsidePair${j}`)
                  ?.classList.toggle('is-current', j === idx);
              });
              const keyEl = document.getElementById('vizDictKey');
              const valEl = document.getElementById('vizDictVal');
              if (keyEl) keyEl.textContent = pair.key;
              if (valEl) valEl.textContent = pair.val;
              document.getElementById('vizDictCursor')?.classList.add('is-lit');
              printed.push(pair.line);
              renderConsoleLines(printed);
              if (idx === d.pairs.length - 1) {
                finish('출력 완료', false);
              }
            });
          });
          break;
        }
      }
    }
  }

  global.LessonVisualizer = LessonVisualizer;
  global.highlightPythonLine = highlightPythonLine;
})(window);
