(function (global) {
  'use strict';

  /**
   * 강의내용.md 기준 8개 순차 학습 개념 데이터
   */
  const LESSONS = [
    {
      id: 1,
      slug: 'definition',
      shortLabel: '함수 정의',
      category: '1단계 · 함수의 기초',
      fileName: '01_function_def.py',
      title: '함수 정의',
      description:
        '함수를 정의한다는 것은 함수의 이름과 실행할 코드를 작성하는 것입니다. def로 함수를 만들고, 실행할 내용은 들여쓰기해서 적습니다.',
      keyPoint: '정의만으로는 함수 안의 문장이 실행되거나 출력되지 않아요!',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '이번에는 함수를 만드는 방법을 배워 볼 거야. def로 이름을 붙이고 실행할 코드를 적어 보자!',
      speechAfter:
        '봐! 함수를 정의하기만 했을 때는 아무것도 출력되지 않지? 컴퓨터가 fhello라는 이름만 기억해 둔 상태야!',
      visualizerTitle: '함수 상자 만들기 (정의 단계)',
      code: [
        'def fhello():',
        '    print("함수를 호출했습니다!")'
      ],
      outputLines: [],
      emptyOutputText: '(출력 없음 — 함수를 정의만 하고 아직 호출하지 않았습니다.)',
      vizType: 'definition',
      vizData: {
        funcName: 'fhello',
        bodyText: 'print("함수를 호출했습니다!")'
      }
    },
    {
      id: 2,
      slug: 'call',
      shortLabel: '함수 호출',
      category: '2단계 · 함수의 기초',
      fileName: '02_function_call.py',
      title: '함수 호출',
      description:
        '정의한 함수를 실행하려면 함수 이름 뒤에 괄호 ()를 붙여 호출합니다. 함수 정의 → fhello() 호출 → 함수 안의 print() 실행 순서로 동작합니다.',
      keyPoint: '함수 이름 뒤에 괄호 ()를 붙여야 비로소 안의 코드가 실행됩니다.',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '이번에는 만든 함수를 실행하는 ‘함수 호출’을 배울 거야. 이름 뒤에 괄호 ()를 붙여 fhello()를 불러 보자!',
      speechAfter:
        '짜잔! fhello()를 호출하자 함수 안으로 점프해서 "함수를 호출했습니다!"가 출력되었어!',
      visualizerTitle: '함수 호출과 실행 점프',
      code: [
        'def fhello():',
        '    print("함수를 호출했습니다!")',
        '',
        'fhello()'
      ],
      outputLines: ['함수를 호출했습니다!'],
      vizType: 'call',
      vizData: {
        funcName: 'fhello',
        callExpr: 'fhello()',
        bodyText: 'print("함수를 호출했습니다!")',
        resultText: '함수를 호출했습니다!'
      }
    },
    {
      id: 3,
      slug: 'parameters',
      shortLabel: '매개변수와 인수',
      category: '3단계 · 값 주고받기',
      fileName: '03_params_args.py',
      title: '매개변수와 인수',
      description:
        '매개변수는 함수가 전달받는 값을 담을 이름이고, 인수는 호출할 때 전달하는 실제 값입니다. na, nb는 매개변수이고 10, 20은 인수입니다.',
      keyPoint: '인수(10, 20) → 매개변수(na, nb) 순서로 짝을 이루어 값이 들어갑니다.',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '이번에는 함수에 값을 넘겨주는 ‘매개변수와 인수’를 배울 거야. 10과 20이 na, nb 상자로 어떻게 들어가는지 확인해 보자!',
      speechAfter:
        '10은 na로, 20은 nb로 쏙 들어갔지? 두 값을 더한 nc = 30을 계산해서 10 + 20 = 30이 출력됐어!',
      visualizerTitle: '인수가 매개변수로 전달되는 과정',
      code: [
        'def funca(na, nb):',
        '    nc = na + nb',
        '    print(na, "+", nb, "=", nc)',
        '',
        'funca(10, 20)'
      ],
      outputLines: ['10 + 20 = 30'],
      vizType: 'params',
      vizData: {
        funcName: 'funca',
        args: [
          { value: '10', type: '인수' },
          { value: '20', type: '인수' }
        ],
        params: [
          { name: 'na', label: '매개변수' },
          { name: 'nb', label: '매개변수' }
        ],
        computeText: 'nc = 10 + 20  →  30',
        printText: '10 + 20 = 30'
      }
    },
    {
      id: 4,
      slug: 'int',
      shortLabel: '정수',
      category: '4단계 · 전달하는 값의 종류 (1/5)',
      fileName: '04_type_int.py',
      title: '매개변수에 전달하는 값: 정수',
      description:
        '매개변수를 만드는 문법은 같아도 호출할 때 서로 다른 종류의 값을 전달할 수 있습니다. 정수 10과 20이 각각 매개변수 a, b에 전달되어 더해집니다.',
      keyPoint: '정수(int)는 소수점이 없는 숫자이며 return으로 계산 결과를 돌려줄 수 있습니다.',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '이제부터는 함수에 전달하는 5가지 값의 종류를 배울 거야. 먼저 소수점이 없는 정수 10과 20을 전달해 보자!',
      speechAfter:
        '정수 10과 20이 a, b로 전달되고, return이 돌려준 30을 print()가 화면에 찍어 주었어!',
      visualizerTitle: '정수(int) 전달 및 반환 과정',
      code: [
        'def add(a, b):',
        '    return a + b',
        '',
        'print(add(10, 20))'
      ],
      outputLines: ['30'],
      vizType: 'returnPair',
      vizData: {
        funcName: 'add',
        typeTag: '정수 (int)',
        typeBadgeClass: 'badge-int',
        args: ['10', '20'],
        params: ['a', 'b'],
        expression: '10 + 20',
        returnVal: '30'
      }
    },
    {
      id: 5,
      slug: 'float',
      shortLabel: '실수',
      category: '5단계 · 전달하는 값의 종류 (2/5)',
      fileName: '05_type_float.py',
      title: '매개변수에 전달하는 값: 실수',
      description:
        '소수점이 있는 실수도 같은 add(a, b) 함수의 매개변수에 그대로 전달할 수 있습니다. 1.5와 2.5가 a, b에 전달되어 4.0이 반환됩니다.',
      keyPoint: '실수(float)끼리 더하면 결과가 딱 떨어져도 4.0처럼 소수점이 유지됩니다.',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '이번에는 소수점이 있는 실수 값을 함수에 전달하는 방법을 배울 거야. 1.5와 2.5의 결과가 어떻게 나오는지 보자!',
      speechAfter:
        '정확해! 1.5 + 2.5의 결과로 정수 4가 아니라 실수 4.0이 반환되어 출력되었어!',
      visualizerTitle: '실수(float) 전달 및 반환 과정',
      code: [
        'def add(a, b):',
        '    return a + b',
        '',
        'print(add(1.5, 2.5))'
      ],
      outputLines: ['4.0'],
      vizType: 'returnPair',
      vizData: {
        funcName: 'add',
        typeTag: '실수 (float)',
        typeBadgeClass: 'badge-float',
        args: ['1.5', '2.5'],
        params: ['a', 'b'],
        expression: '1.5 + 2.5',
        returnVal: '4.0'
      }
    },
    {
      id: 6,
      slug: 'string',
      shortLabel: '문자열',
      category: '6단계 · 전달하는 값의 종류 (3/5)',
      fileName: '06_type_string.py',
      title: '매개변수에 전달하는 값: 문자열',
      description:
        '파이썬에서 글자는 따옴표로 감싸 문자열로 표현합니다. "함수를 호출했습니다!"라는 문자열 전체가 매개변수 message에 전달됩니다.',
      keyPoint: '문자열(str)은 반드시 큰따옴표(" ")나 작은따옴표(\' \')로 감싸서 전달합니다.',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '이번에는 글자를 담은 문자열을 함수에 전달하는 방법을 배울 거야. 따옴표로 감싼 문장이 message에 어떻게 담기는지 보자!',
      speechAfter:
        '문자열 "함수를 호출했습니다!"가 그대로 message에 들어가서 화면에 출력되었어!',
      visualizerTitle: '문자열(str) 전달 과정',
      code: [
        'def show_message(message):',
        '    print(message)',
        '',
        'show_message("함수를 호출했습니다!")'
      ],
      outputLines: ['함수를 호출했습니다!'],
      vizType: 'string',
      vizData: {
        funcName: 'show_message',
        typeTag: '문자열 (str)',
        argValue: '"함수를 호출했습니다!"',
        paramName: 'message',
        outputText: '함수를 호출했습니다!'
      }
    },
    {
      id: 7,
      slug: 'list',
      shortLabel: '리스트',
      category: '7단계 · 전달하는 값의 종류 (4/5)',
      fileName: '07_type_list.py',
      title: '매개변수에 전달하는 값: 리스트',
      description:
        '대괄호 [ ]로 묶은 리스트 [5, 10, 7] 전체가 하나의 인수로 매개변수 temperatures에 전달됩니다. 함수 안의 for문은 요소를 하나씩 꺼내 출력합니다.',
      keyPoint: '여러 값을 담은 리스트 하나를 매개변수 1개에 통째로 전달할 수 있습니다.',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '이번에는 여러 값을 묶은 리스트를 한 번에 전달하는 방법을 배울 거야. [5, 10, 7]이 하나씩 꺼내지는 과정을 살펴보자!',
      speechAfter:
        '리스트 전체가 temperatures로 들어간 뒤, for문이 5, 10, 7을 차례로 꺼내서 세 줄로 출력했어!',
      visualizerTitle: '리스트(list) 전달과 반복 꺼내기',
      code: [
        'def show_temperatures(temperatures):',
        '    for temperature in temperatures:',
        '        print(temperature)',
        '',
        'show_temperatures([5, 10, 7])'
      ],
      outputLines: ['5', '10', '7'],
      vizType: 'listLoop',
      vizData: {
        funcName: 'show_temperatures',
        paramName: 'temperatures',
        loopVar: 'temperature',
        items: ['5', '10', '7']
      }
    },
    {
      id: 8,
      slug: 'dict',
      shortLabel: '딕셔너리',
      category: '8단계 · 전달하는 값의 종류 (5/5)',
      fileName: '08_type_dict.py',
      title: '매개변수에 전달하는 값: 딕셔너리',
      description:
        '중괄호 { }로 만든 딕셔너리 전체가 temperatures에 전달되고, .items()를 사용해 시간대(키)와 온도(값)를 한 쌍씩 꺼내 출력합니다.',
      keyPoint: '딕셔너리.items()는 (키, 값) 쌍을 하나씩 꺼내 두 변수에 차례로 넣어 줍니다.',
      mascotPose: 'assets/irumae.png',
      mascotPoseAfter: 'assets/irumae.png',
      speechBefore:
        '마지막 개념으로 이름표(키)와 값이 짝지어진 딕셔너리를 배울 거야. .items()로 쌍을 하나씩 꺼내는 모습을 확인해 보자!',
      speechAfter:
        '와, 8개 개념을 모두 마쳤어! 이제 아래 퀴즈 시작하기 버튼을 눌러 배운 내용을 확인해 보자!',
      visualizerTitle: '딕셔너리(dict) 전달과 .items() 꺼내기',
      code: [
        'def show_weather(temperatures):',
        '    for time, temperature in temperatures.items():',
        '        print(time, "온도는", temperature, "도이다.")',
        '',
        'show_weather({"아침": 5, "점심": 10, "저녁": 7})'
      ],
      outputLines: [
        '아침 온도는 5 도이다.',
        '점심 온도는 10 도이다.',
        '저녁 온도는 7 도이다.'
      ],
      vizType: 'dictLoop',
      vizData: {
        funcName: 'show_weather',
        paramName: 'temperatures',
        pairs: [
          { key: '"아침"', val: '5', line: '아침 온도는 5 도이다.' },
          { key: '"점심"', val: '10', line: '점심 온도는 10 도이다.' },
          { key: '"저녁"', val: '7', line: '저녁 온도는 7 도이다.' }
        ]
      }
    }
  ];

  global.PYFUNC_LESSONS = LESSONS;
})(window);
