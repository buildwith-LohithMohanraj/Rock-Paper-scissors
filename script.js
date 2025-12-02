/* Rock Paper Scissors Arcade
   - Core gameplay: buttons, messages, scores, win animation
   - AI difficulties: easy (random), normal (mix), hard (counter last move)
   - Themes: dark, emoji, meme
   - Advanced: sounds, win streak, leaderboard via localStorage
*/

/* ---------- State ---------- */
const moves = ["rock", "paper", "scissors"];
let playerScore = 0;
let computerScore = 0;
let winStreak = 0;
let lastPlayerMove = null;

const elements = {
  difficulty: document.getElementById("difficulty"),
  theme: document.getElementById("theme"),
  playerScore: document.getElementById("player-score"),
  computerScore: document.getElementById("computer-score"),
  winStreak: document.getElementById("win-streak"),
  result: document.getElementById("result"),
  playerMove: document.getElementById("player-move"),
  computerMove: document.getElementById("computer-move"),
  winAnimation: document.getElementById("win-animation"),
  resetBtn: document.getElementById("reset-btn"),
  leaderboard: document.getElementById("leaderboard"),
  saveForm: document.getElementById("save-form"),
  playerName: document.getElementById("player-name"),
  clearLeaderboard: document.getElementById("clear-leaderboard"),
  audioWin: document.getElementById("audio-win"),
  audioLose: document.getElementById("audio-lose"),
  audioTie: document.getElementById("audio-tie"),
};

/* ---------- Utility ---------- */
function updateScores() {
  elements.playerScore.textContent = playerScore;
  elements.computerScore.textContent = computerScore;
  elements.winStreak.textContent = winStreak;
}

function showWinAnimation() {
  elements.winAnimation.classList.add("active");
  setTimeout(() => elements.winAnimation.classList.remove("active"), 800);
}

function playSound(type) {
  // Optional: Safe playback
  const map = {
    win: elements.audioWin,
    lose: elements.audioLose,
    tie: elements.audioTie,
  };
  const audio = map[type];
  if (audio && audio.play) {
    audio.currentTime = 0;
    audio.play().catch(() => { /* ignore autoplay restrictions */ });
  }
}

/* ---------- AI Logic ---------- */
/* Counters: rock <- paper, paper <- scissors, scissors <- rock */
function counterMove(move) {
  if (move === "rock") return "paper";
  if (move === "paper") return "scissors";
  return "rock";
}

function randomMove() {
  return moves[Math.floor(Math.random() * moves.length)];
}

/* Difficulty behaviors:
   - Easy: pure random
   - Normal: 50% random, 50% counter last player move (if available)
   - Hard: 70% counter last player move, else random
*/
function getComputerMove(difficulty) {
  if (difficulty === "easy") return randomMove();

  if (difficulty === "normal") {
    if (!lastPlayerMove || Math.random() < 0.5) return randomMove();
    return counterMove(lastPlayerMove);
  }

  // hard
  if (lastPlayerMove && Math.random() < 0.7) {
    return counterMove(lastPlayerMove);
  }
  return randomMove();
}

/* ---------- Round Resolution ---------- */
function decideWinner(player, computer) {
  if (player === computer) return "tie";
  const wins =
    (player === "rock" && computer === "scissors") ||
    (player === "paper" && computer === "rock") ||
    (player === "scissors" && computer === "paper");
  return wins ? "win" : "lose";
}

function setResultMessage(outcome, player, computer) {
  const verb = {
    rock: { scissors: "crushes" },
    paper: { rock: "covers" },
    scissors: { paper: "cuts" },
  };
  let msg = "";
  if (outcome === "tie") {
    msg = "It's a tie!";
  } else if (outcome === "win") {
    const v = verb[player]?.[computer] || "beats";
    msg = `You win! ${capitalize(player)} ${v} ${computer}.`;
  } else {
    const v = verb[computer]?.[player] || "beats";
    msg = `You lose! ${capitalize(computer)} ${v} ${player}.`;
  }
  elements.result.textContent = msg;
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/* ---------- Handlers ---------- */
function onPlayerMove(playerMove) {
  const difficulty = elements.difficulty.value;
  const computerMove = getComputerMove(difficulty);
  lastPlayerMove = playerMove;

  const outcome = decideWinner(playerMove, computerMove);

  // Update UI
  elements.playerMove.textContent = playerMove;
  elements.computerMove.textContent = computerMove;
  setResultMessage(outcome, playerMove, computerMove);

  // Scores & streaks
  if (outcome === "win") {
    playerScore++;
    winStreak++;
    showWinAnimation();
    playSound("win");
  } else if (outcome === "lose") {
    computerScore++;
    winStreak = 0;
    playSound("lose");
  } else {
    playSound("tie");
    // streak unchanged on tie
  }
  updateScores();
}

function resetGame() {
  playerScore = 0;
  computerScore = 0;
  winStreak = 0;
  lastPlayerMove = null;
  elements.playerMove.textContent = "—";
  elements.computerMove.textContent = "—";
  elements.result.textContent = "Make your move!";
  updateScores();
}

/* ---------- Theme ---------- */
function applyTheme(theme) {
  document.body.classList.remove("theme-dark", "theme-emoji", "theme-meme");
  document.body.classList.add(`theme-${theme}`);
}

/* ---------- Leaderboard (localStorage) ---------- */
const LB_KEY = "rps_leaderboard_v1";

function getLeaderboard() {
  try {
    const data = JSON.parse(localStorage.getItem(LB_KEY) || "[]");
    if (Array.isArray(data)) return data;
  } catch (e) {}
  return [];
}

function setLeaderboard(list) {
  localStorage.setItem(LB_KEY, JSON.stringify(list));
}

function renderLeaderboard() {
  const list = getLeaderboard()
    .sort((a, b) => b.streak - a.streak)
    .slice(0, 10);

  elements.leaderboard.innerHTML = "";
  list.forEach((item, idx) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>#${idx + 1} ${escapeHTML(item.name)}</span><span>${item.streak}</span>`;
    elements.leaderboard.appendChild(li);
  });
}

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function saveCurrentStreak(name) {
  const trimmed = String(name || "").trim();
  if (!trimmed) {
    alert("Please enter a name to save your streak.");
    return;
  }
  const list = getLeaderboard();
  list.push({ name: trimmed, streak: winStreak, date: Date.now() });
  setLeaderboard(list);
  renderLeaderboard();
  elements.playerName.value = "";
}

/* ---------- Init ---------- */
function bindControls() {
  // Standard buttons
  document.querySelectorAll(".choices .choice").forEach(btn => {
    btn.addEventListener("click", () => onPlayerMove(btn.dataset.move));
  });
  // Emoji theme buttons
  document.querySelectorAll(".emoji-choices .choice").forEach(btn => {
    btn.addEventListener("click", () => onPlayerMove(btn.dataset.move));
  });

  elements.resetBtn.addEventListener("click", resetGame);

  elements.theme.addEventListener("change", (e) => applyTheme(e.target.value));
  applyTheme(elements.theme.value);

  elements.saveForm.addEventListener("submit", (e) => {
    e.preventDefault();
    saveCurrentStreak(elements.playerName.value);
  });

  elements.clearLeaderboard.addEventListener("click", () => {
    if (confirm("Clear leaderboard? This cannot be undone.")) {
      localStorage.removeItem(LB_KEY);
      renderLeaderboard();
    }
  });
}

function main() {
  updateScores();
  renderLeaderboard();
  bindControls();
}

document.addEventListener("DOMContentLoaded", main);