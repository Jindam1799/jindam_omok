# 덩이 오목 · 五子棋

문제를 맞히면 돌이 놓이는 중국어 오목. 진담중국어 · © 2026 JINDAM LANGUAGE LAB. All rights reserved.

| 파일 | 내용 |
|---|---|
| `hsk4.js` | HSK 4급 짝꿍어휘 1000단어 · 3000개 (자동 생성, 직접 고치지 않기) |
| `data.js` · `study.js` | 회화 1–4과 (2026-12-25부터 게임에서 뺌, 파일만 보관) |
| `script.js` · `style.css` · `index.html` | 놀이 규칙 · 디자인 · 화면 |
| `art/` | 그림 원본(SVG)과 색연필 질감 굽기 (`python3 art/build.py`) |

- **과 나누기**: 한 과에 단어 20개, 모두 50과 (`script.js`의 `SEC`)
- **4급 문제 고치기**: 단어장 저장소 `jindam_hsk3.0_dapei_H4`를 고친 뒤 `python3 tools/build_hsk4.py <단어장 data.js>`
- **음성**: 진담 공용 음성(`JINDAM_CHINESE_JINAH/voice`, Azure). 아직 없는 글은 기기의 중국어 목소리로 읽음
- 파일을 고치면 `index.html`의 `?v=` 숫자를 올리기
