// quiz.js
// - UI 제어
// - 문제 순서/섞기
// - 정답 체크 & 점수/콤보
// - 오답노트
// - 이미지 자동 매칭(./images/{id}.png)

const DEFAULT_CATEGORY = "국시 3교시 실기";

// rawQuestions 는 questions.js 에서 전역으로 들어옴
const questionBank = rawQuestions.map((q, idx) => ({
  id: idx + 1,                 // 1번 → images/1.png
  category: DEFAULT_CATEGORY,  // 나중에 필요하면 카테고리 분리 가능
  ...q
}));

// ===== DOM =====
const categorySelect = document.getElementById("categorySelect");
const categoryChip = document.getElementById("categoryChip");
const questionTextEl = document.getElementById("questionText");
const questionImageEl = document.getElementById("questionImage");
const optionsListEl = document.getElementById("optionsList");
const qIndexEl = document.getElementById("qIndex");
const feedbackEl = document.getElementById("feedback");
const checkBtn = document.getElementById("checkBtn");
const nextBtn = document.getElementById("nextBtn");
const shuffleBtn = document.getElementById("shuffleBtn");

const statProgressEl = document.getElementById("statProgress");
const statCountEl = document.getElementById("statCount");
const statAccuracyEl = document.getElementById("statAccuracy");
const statScoreEl = document.getElementById("statScore");
const statComboEl = document.getElementById("statCombo");
const statBestComboEl = document.getElementById("statBestCombo");
const wrongListEl = document.getElementById("wrongList");

// ===== 상태 =====
let filteredQuestions = [...questionBank]; // 카테고리/섞기 이후 실제 사용 배열
let currentIndex = 0;                      // filteredQuestions 기준 인덱스
let score = 0;
let correctCount = 0;
let answeredCount = 0;
let combo = 0;
let bestCombo = 0;
let wrongNote = [];

// ===== 유틸 =====
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function resetStats() {
  score = 0;
  correctCount = 0;
  answeredCount = 0;
  combo = 0;
  bestCombo = 0;
  wrongNote = [];
  updateStats();
  renderWrongList();
}

function applyFilterAndShuffle() {
  // 지금은 카테고리 하나지만, 구조는 확장 가능하게 유지
  const sel = categorySelect.value;
  if (sel === "ALL") {
    filteredQuestions = [...questionBank];
    categoryChip.textContent = DEFAULT_CATEGORY;
  } else {
    filteredQuestions = questionBank.filter((q) => q.category === sel);
    categoryChip.textContent = sel;
  }
  filteredQuestions = shuffleArray(filteredQuestions);
  currentIndex = 0;
  resetStats();
  renderQuestion();
}

// ===== 렌더링 =====
function renderQuestion() {
  if (!filteredQuestions.length) {
    questionTextEl.textContent =
      "해당 파트에 등록된 문제가 없습니다. questions.js에 문제를 추가해 주세요.";
    optionsListEl.innerHTML = "";
    qIndexEl.textContent = "문제 0 / 0";
    feedbackEl.textContent = "";
    feedbackEl.className = "";
    questionImageEl.style.display = "none";
    checkBtn.disabled = true;
    nextBtn.disabled = true;
    return;
  }

  if (currentIndex < 0) currentIndex = 0;
  if (currentIndex >= filteredQuestions.length) currentIndex = 0;

  const q = filteredQuestions[currentIndex];

  // 텍스트
  questionTextEl.textContent = q.question;
  qIndexEl.textContent = `문제 ${currentIndex + 1} / ${filteredQuestions.length}`;
  feedbackEl.textContent = "";
  feedbackEl.className = "";
  nextBtn.disabled = true;
  checkBtn.disabled = false;

  // 보기 렌더링
  optionsListEl.innerHTML = "";
  q.options.forEach((opt, idx) => {
    const li = document.createElement("li");
    li.className = "option-item";
    li.dataset.index = String(idx + 1);
    li.innerHTML = `
      <span class="option-label">${idx + 1}.</span>
      <div class="option-text">
        <label>
          <input type="radio" name="option" value="${idx + 1}" />
          ${opt}
        </label>
      </div>
    `;
    li.addEventListener("click", () => {
      const radio = li.querySelector("input[type='radio']");
      radio.checked = true;
    });
    optionsListEl.appendChild(li);
  });

  // 🔥 이미지 자동 매칭
  // ./images/{id}.png 를 시도 → 있으면 보여주고, 없으면 숨김
  const imgPath = `./images/${q.id}.png`;
  questionImageEl.style.display = "none";
  questionImageEl.removeAttribute("src");

  questionImageEl.onload = () => {
    questionImageEl.style.display = "block";
  };
  questionImageEl.onerror = () => {
    questionImageEl.style.display = "none";
  };
  questionImageEl.src = imgPath;

  updateStats();
}

function getSelectedOption() {
  const radios = document.querySelectorAll("input[name='option']");
  for (const r of radios) {
    if (r.checked) return parseInt(r.value, 10);
  }
  return null;
}

function markOptions(correctIdx, chosenIdx) {
  const items = optionsListEl.querySelectorAll(".option-item");
  items.forEach((item) => {
    const idx = parseInt(item.dataset.index, 10);
    item.classList.remove("correct", "wrong");
    if (idx === correctIdx) {
      item.classList.add("correct");
    }
    if (chosenIdx && idx === chosenIdx && chosenIdx !== correctIdx) {
      item.classList.add("wrong");
    }
  });
}

function addWrongNote(question, chosenText) {
  if (wrongNote.find((w) => w.id === question.id)) return;
  wrongNote.push({
    id: question.id,
    category: question.category,
    question: question.question,
    correct: question.options[question.answer - 1],
    explanation: question.explanation || "",
    chosen: chosenText
  });
  renderWrongList();
}

function renderWrongList() {
  wrongListEl.innerHTML = "";
  if (!wrongNote.length) {
    wrongListEl.innerHTML =
      '<div class="mini" style="margin-top:4px;">오답이 아직 없습니다. 틀린 문제들이 여기 쌓입니다.</div>';
    return;
  }

  wrongNote.forEach((w, idx) => {
    const div = document.createElement("div");
    div.className = "wrong-item";
    div.innerHTML = `
      <div class="mini">#${idx + 1} · ${w.category}</div>
      <div><strong>Q.</strong> ${w.question}</div>
      <div><strong>정답:</strong> ${w.correct}</div>
      <div class="mini"><strong>해설:</strong> ${w.explanation}</div>
    `;
    wrongListEl.appendChild(div);
  });
}

function updateStats() {
  const total = filteredQuestions.length || 1;
  // currentIndex는 "지금까지 진행한 문제 수" 느낌으로 사용
  const progress = Math.round((currentIndex / total) * 100);
  statProgressEl.textContent = `${progress}%`;
  statCountEl.textContent = `${currentIndex} / ${total}문제`;

  const accuracy =
    answeredCount === 0 ? 0 : Math.round((correctCount / answeredCount) * 100);
  statAccuracyEl.textContent = `${accuracy}%`;
  statScoreEl.textContent = `${score}점`;
  statComboEl.textContent = String(combo);
  statBestComboEl.textContent = `최고 ${bestCombo}연속`;
}

// ===== 채점 =====
function checkQuizAnswer() {
  if (!filteredQuestions.length) return;
  const q = filteredQuestions[currentIndex];
  const selected = getSelectedOption();

  if (!selected) {
    feedbackEl.textContent = "보기를 하나 선택해 줘!";
    feedbackEl.className = "wrong";
    return;
  }

  const isCorrect = selected === q.answer;
  answeredCount++;

  if (isCorrect) {
    feedbackEl.textContent = "정답! 👍";
    feedbackEl.className = "correct";
    correctCount++;
    combo++;
    score += 5;
    if (combo > bestCombo) bestCombo = combo;
  } else {
    const chosenText = q.options[selected - 1];
    feedbackEl.textContent = `오답 😢 정답은 ${q.answer}번: ${q.options[q.answer - 1]}`;
    feedbackEl.className = "wrong";
    addWrongNote(q, chosenText);
    combo = 0;
    score = Math.max(0, score - 1);
  }

  markOptions(q.answer, selected);
  nextBtn.disabled = false;
  updateStats();
}

// ===== 다음 문제 =====
function gotoNext() {
  if (!filteredQuestions.length) return;

  if (currentIndex < filteredQuestions.length - 1) {
    currentIndex++;
    renderQuestion();
  } else {
    feedbackEl.textContent =
      "모든 문제를 풀었어요! 🎉 다시 섞어서 복습해보자.";
    feedbackEl.className = "correct";
    nextBtn.disabled = true;
  }
}

// ===== 이벤트 바인딩 =====
checkBtn.addEventListener("click", () => {
  if (!filteredQuestions.length) {
    feedbackEl.textContent =
      "먼저 questions.js에 문제를 추가해야 합니다.";
    feedbackEl.className = "wrong";
    return;
  }
  checkQuizAnswer();
});

nextBtn.addEventListener("click", () => {
  gotoNext();
});

shuffleBtn.addEventListener("click", () => {
  applyFilterAndShuffle();
});

categorySelect.addEventListener("change", () => {
  applyFilterAndShuffle();
});

// ===== 초기화 =====
applyFilterAndShuffle();
renderWrongList();
