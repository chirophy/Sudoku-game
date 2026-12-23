document.addEventListener("DOMContentLoaded", () => {
  const board = document.getElementById("sudoku-board");
  const difficultySelect = document.getElementById("difficulty");
  const checkBtn = document.getElementById("check");
  const solveBtn = document.getElementById("solve");
  const hintBtn = document.getElementById("hint");
  const candidatesBtn = document.getElementById("show-candidates");
  const numButtons = Array.from(document.querySelectorAll(".num-btn"));
  const gameActionButtons = [
    checkBtn,
    solveBtn,
    hintBtn,
    candidatesBtn,
    ...numButtons,
  ];
  const statusDiv = document.getElementById("status");
  const minutesSpan = document.getElementById("minutes");
  const secondsSpan = document.getElementById("seconds");

  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const cellIndices = Array.from({ length: 81 }, (_, index) => index);
  const peerIndices = cellIndices.map((index) => {
    const row = Math.floor(index / 9);
    const col = index % 9;

    return cellIndices.filter((other) => {
      if (other === index) return false;

      const otherRow = Math.floor(other / 9);
      const otherCol = other % 9;
      return (
        otherRow === row ||
        otherCol === col ||
        (Math.floor(otherRow / 3) === Math.floor(row / 3) &&
          Math.floor(otherCol / 3) === Math.floor(col / 3))
      );
    });
  });

  const cells = cellIndices.map((index) => {
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.dataset.index = index;
    board.appendChild(cell);
    return cell;
  });

  let puzzle = [];
  let solution = [];
  let currentGrid = [];
  let selectedIndex = null;
  const hintedCells = new Set();
  let gameActive = false;
  let showingCandidates = false;
  let showingCheckResult = false;
  let timerInterval = null;
  let startedAt = 0;

  setupEventListeners();
  updateControlsState();

  function setupEventListeners() {
    board.addEventListener("click", (event) => {
      if (!gameActive) return;

      const cell = event.target.closest(".cell");
      if (!cell) return;

      const index = Number(cell.dataset.index);
      selectCell(index);
      board.focus({ preventScroll: true });
    });

    board.addEventListener("keydown", (event) => {
      if (
        !gameActive ||
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
      ) {
        return;
      }

      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        setSelectedValue(Number(event.key));
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        setSelectedValue(0);
      } else if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)
      ) {
        event.preventDefault();
        navigateWithArrowKeys(event.key);
      }
    });

    numButtons.forEach((button) => {
      button.addEventListener("click", () => {
        setSelectedValue(Number(button.dataset.num));
        focusBoardIfActive();
      });
    });

    document.getElementById("new-game").addEventListener("click", startNewGame);
    checkBtn.addEventListener("click", () => {
      checkSolution();
      focusBoardIfActive();
    });
    solveBtn.addEventListener("click", solvePuzzle);
    hintBtn.addEventListener("click", () => {
      giveHint();
      focusBoardIfActive();
    });
    candidatesBtn.addEventListener("click", () => {
      toggleCandidates();
      focusBoardIfActive();
    });

    document.addEventListener("visibilitychange", () => {
      if (gameActive && !document.hidden) {
        updateTimerDisplay();
      }
    });
  }

  function startNewGame() {
    stopTimer();
    const generated = generatePuzzle(difficultySelect.value);
    puzzle = generated.puzzle;
    solution = generated.solution;
    currentGrid = [...puzzle];
    selectedIndex = currentGrid.indexOf(0);
    hintedCells.clear();
    gameActive = true;
    updateControlsState();
    setCandidatesVisible(false);
    renderBoard();
    startTimer();
    setStatus("新局已开始，祝你好运！");
    board.focus({ preventScroll: true });
  }

  function updateControlsState() {
    gameActionButtons.forEach((button) => {
      button.disabled = !gameActive;
    });
  }

  function focusBoardIfActive() {
    if (gameActive) {
      board.focus({ preventScroll: true });
    }
  }

  function generatePuzzle(difficulty) {
    const clueTargets = { easy: 51, medium: 36, hard: 26 };
    const clueTarget = clueTargets[difficulty] ?? clueTargets.medium;
    let bestResult;
    let fewestClues = cellIndices.length + 1;

    for (let attempt = 0; attempt < 3; attempt++) {
      const [solvedGrid] = findSolutions(Array(cellIndices.length).fill(0), 1, true);
      const clues = [...solvedGrid];
      let clueCount = clues.length;

      for (const index of shuffleArray([...cellIndices])) {
        clues[index] = 0;

        if (findSolutions(clues, 2).length !== 1) {
          clues[index] = solvedGrid[index];
          continue;
        }

        clueCount--;
        if (clueCount === clueTarget) {
          return { puzzle: clues, solution: solvedGrid };
        }
      }

      if (clueCount < fewestClues) {
        bestResult = { puzzle: clues, solution: solvedGrid };
        fewestClues = clueCount;
      }
    }

    // 多次尝试后仍未达到目标时，使用线索最少的唯一解题目。
    return bestResult;
  }

  function findSolutions(grid, limit, randomize = false) {
    const solutions = [];

    function search() {
      let nextIndex = -1;
      let options = null;

      // 优先搜索可填数字最少的空格。
      for (const index of cellIndices) {
        if (grid[index] !== 0) continue;

        const candidates = getCandidates(grid, index);
        if (candidates.length === 0) return;

        if (!options || candidates.length < options.length) {
          nextIndex = index;
          options = candidates;
          if (options.length === 1) break;
        }
      }

      if (nextIndex === -1) {
        solutions.push([...grid]);
        return;
      }

      if (randomize) shuffleArray(options);

      for (const value of options) {
        grid[nextIndex] = value;
        search();
        grid[nextIndex] = 0;
        if (solutions.length >= limit) return;
      }
    }

    search();
    return solutions;
  }

  function getCandidates(grid, index) {
    const usedNumbers = new Set(peerIndices[index].map((peer) => grid[peer]));
    return digits.filter((value) => !usedNumbers.has(value));
  }

  function hasConflict(grid, index) {
    const value = grid[index];
    return value !== 0 && peerIndices[index].some((peer) => grid[peer] === value);
  }

  function renderBoard() {
    cells.forEach((cell, index) => {
      const value = currentGrid[index];
      const given = puzzle[index] !== 0;
      cell.classList.toggle("given", given);
      cell.classList.toggle("hint", hintedCells.has(index));
      cell.classList.toggle("error", !given && hasConflict(currentGrid, index));

      if (value === 0 && showingCandidates) {
        const candidates = getCandidates(currentGrid, index);
        const container = document.createElement("div");
        container.className = "candidates";

        for (const digit of digits) {
          const span = document.createElement("span");
          if (candidates.includes(digit)) {
            span.textContent = digit;
          }
          container.appendChild(span);
        }

        cell.replaceChildren(container);
      } else {
        cell.textContent = value || "";
      }
    });

    renderSelection();
  }

  function renderSelection() {
    const selectedValue = currentGrid[selectedIndex];
    cells.forEach((cell, index) => {
      cell.classList.toggle("selected", index === selectedIndex);
      cell.classList.toggle(
        "same-number",
        Boolean(selectedValue && currentGrid[index] === selectedValue)
      );
    });
  }

  function selectCell(index) {
    selectedIndex = index;
    renderSelection();
  }

  function setSelectedValue(value, fromHint = false) {
    if (!gameActive || selectedIndex === null || puzzle[selectedIndex] !== 0) {
      return;
    }

    const valueChanged = currentGrid[selectedIndex] !== value;
    currentGrid[selectedIndex] = value;
    if (fromHint) {
      hintedCells.add(selectedIndex);
    } else {
      hintedCells.delete(selectedIndex);
    }

    renderBoard();

    if (!currentGrid.includes(0)) {
      checkSolution();
    } else if (valueChanged && showingCheckResult) {
      setStatus("游戏进行中。");
    }
  }

  function setStatus(message, isCheckResult = false, tone = "") {
    statusDiv.textContent = message;
    statusDiv.classList.toggle("success", tone === "success");
    statusDiv.classList.toggle("error", tone === "error");
    showingCheckResult = isCheckResult;
  }

  function checkSolution() {
    if (!gameActive) return;

    if (cellIndices.some((index) => hasConflict(currentGrid, index))) {
      setStatus("棋盘上有重复的数字，请检查标红格子。", true, "error");
    } else if (currentGrid.includes(0)) {
      setStatus("目前没有数字冲突，棋盘还没填完。", true);
    } else {
      finishGame(true);
    }
  }

  function solvePuzzle() {
    if (!gameActive) return;

    currentGrid = [...solution];
    selectedIndex = null;
    hintedCells.clear();
    finishGame(false);
  }

  function giveHint() {
    if (!gameActive) return;

    if (currentGrid[selectedIndex] === solution[selectedIndex]) {
      const firstEmptyIndex = currentGrid.indexOf(0);
      const nextIndex =
        firstEmptyIndex === -1
          ? currentGrid.findIndex((value, index) => value !== solution[index])
          : firstEmptyIndex;
      if (nextIndex === -1) return;
      selectedIndex = nextIndex;
    }

    setSelectedValue(solution[selectedIndex], true);
  }

  function finishGame(solvedByPlayer) {
    gameActive = false;
    updateControlsState();
    stopTimer();
    const finalTime = updateTimerDisplay();
    setCandidatesVisible(false);
    renderBoard();
    const message = solvedByPlayer
      ? "恭喜通关！用时 " + finalTime + "。"
      : "已显示完整答案。";
    setStatus(message, false, solvedByPlayer ? "success" : "");
  }

  function setCandidatesVisible(visible) {
    showingCandidates = visible;
    candidatesBtn.setAttribute("aria-pressed", String(visible));
  }

  function toggleCandidates() {
    if (!gameActive) return;

    setCandidatesVisible(!showingCandidates);
    renderBoard();
  }

  function navigateWithArrowKeys(key) {
    let row = Math.floor(selectedIndex / 9);
    let col = selectedIndex % 9;

    switch (key) {
      case "ArrowUp":
        row = Math.max(0, row - 1);
        break;
      case "ArrowDown":
        row = Math.min(8, row + 1);
        break;
      case "ArrowLeft":
        col = Math.max(0, col - 1);
        break;
      case "ArrowRight":
        col = Math.min(8, col + 1);
        break;
    }

    selectCell(row * 9 + col);
  }

  function startTimer() {
    startedAt = performance.now();
    updateTimerDisplay();
    timerInterval = setInterval(updateTimerDisplay, 1000);
  }

  function stopTimer() {
    if (timerInterval !== null) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerDisplay() {
    const elapsedSeconds = Math.floor((performance.now() - startedAt) / 1000);
    const minutes = padZero(Math.floor(elapsedSeconds / 60));
    const seconds = padZero(elapsedSeconds % 60);
    minutesSpan.textContent = minutes;
    secondsSpan.textContent = seconds;
    return minutes + ":" + seconds;
  }

  function padZero(value) {
    return String(value).padStart(2, "0");
  }

  function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }
});
