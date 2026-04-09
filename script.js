const pages = {
  home: {
    title: "Обзор клиента",
    text: "Раздел показывает ключевую информацию по проекту и демонстрирует, как интерфейс может переключаться между экранами через history.pushState без перезагрузки страницы.",
  },
  gallery: {
    title: "Медиа и визуализация",
    text: "Этот экран акцентирует внимание на визуальной подаче: Canvas API отрисовывает сцену в реальном времени, а requestAnimationFrame поддерживает плавность и отзывчивость.",
  },
  analytics: {
    title: "Отчёты и расчёты",
    text: "Здесь можно запускать фоновые вычисления для клиентской аналитики. Web Worker берёт нагрузку на себя и возвращает прогресс в интерфейс без подвисаний.",
  },
};

const historyStatus = document.getElementById("historyStatus");
const historyMessage = document.getElementById("historyMessage");
const pageContent = document.getElementById("pageContent");
const pageButtons = Array.from(document.querySelectorAll(".page-button"));
const backButton = document.getElementById("backButton");
const forwardButton = document.getElementById("forwardButton");
const resetHistoryButton = document.getElementById("resetHistoryButton");
let currentHistoryIndex = 0;
let maxHistoryIndex = 0;

function showPage(pageKey, fromHistory = false) {
  const page = pages[pageKey];

  if (!page) {
    historyMessage.textContent = "Не удалось открыть раздел: состояние страницы повреждено.";
    historyStatus.textContent = "Ошибка";
    return;
  }

  pageContent.innerHTML = `
    <h3>${page.title}</h3>
    <p>${page.text}</p>
  `;

  pageButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageKey);
  });

  historyStatus.textContent = fromHistory ? "История обновлена" : "Переход выполнен";
  historyMessage.textContent = `Открыт раздел "${page.title}". Переходы можно выполнять через интерфейс и стандартную историю браузера.`;
  updateHistoryButtons();
}

function navigateTo(pageKey) {
  if (!pages[pageKey]) {
    historyStatus.textContent = "Ошибка";
    historyMessage.textContent = "Переход не выполнен: выбранный раздел недоступен.";
    return;
  }

  currentHistoryIndex += 1;
  maxHistoryIndex = currentHistoryIndex;
  history.pushState({ page: pageKey, index: currentHistoryIndex }, "", `#${pageKey}`);
  showPage(pageKey);
}

function updateHistoryButtons() {
  backButton.disabled = currentHistoryIndex <= 0;
  forwardButton.disabled = currentHistoryIndex >= maxHistoryIndex;
}

pageButtons.forEach((button) => {
  button.addEventListener("click", () => navigateTo(button.dataset.page));
});

backButton.addEventListener("click", () => {
  history.back();
});

forwardButton.addEventListener("click", () => {
  history.forward();
});

resetHistoryButton.addEventListener("click", () => {
  const defaultPage = "home";
  currentHistoryIndex = 0;
  maxHistoryIndex = 0;
  history.replaceState({ page: defaultPage, index: 0 }, "", `#${defaultPage}`);
  showPage(defaultPage, true);
  historyStatus.textContent = "История сброшена";
  historyMessage.textContent = "Начальная точка маршрута восстановлена через history.replaceState.";
});

window.addEventListener("popstate", (event) => {
  const pageKey = event.state?.page || location.hash.slice(1) || "home";
  currentHistoryIndex = Number.isFinite(event.state?.index) ? event.state.index : 0;
  maxHistoryIndex = Math.max(maxHistoryIndex, currentHistoryIndex);
  showPage(pageKey, true);
});

const initialPage = location.hash.slice(1);
if (pages[initialPage]) {
  history.replaceState({ page: initialPage, index: 0 }, "", `#${initialPage}`);
  showPage(initialPage, true);
} else {
  history.replaceState({ page: "home", index: 0 }, "", "#home");
  showPage("home", true);
}

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const canvasStatus = document.getElementById("canvasStatus");
const canvasMessage = document.getElementById("canvasMessage");
const particleCountInput = document.getElementById("particleCount");
const particleCountValue = document.getElementById("particleCountValue");
const speedControlInput = document.getElementById("speedControl");
const speedControlValue = document.getElementById("speedControlValue");
const toggleAnimationButton = document.getElementById("toggleAnimationButton");
const burstButton = document.getElementById("burstButton");
const toggleDrawButton = document.getElementById("toggleDrawButton");
const clearDrawingButton = document.getElementById("clearDrawingButton");

const pointer = {
  x: canvas.width / 2,
  y: canvas.height / 2,
  active: false,
};

let animationFrameId = 0;
let isAnimationRunning = true;
let speedFactor = 0.6 + Number(speedControlInput.value) * 0.28;
let particles = [];
let isDrawMode = false;
let isDrawing = false;
let lastDrawPoint = null;
const drawingLayer = document.createElement("canvas");
drawingLayer.width = canvas.width;
drawingLayer.height = canvas.height;
const drawingCtx = drawingLayer.getContext("2d");
drawingCtx.lineCap = "round";
drawingCtx.lineJoin = "round";
drawingCtx.strokeStyle = "rgba(255, 255, 255, 0.92)";
drawingCtx.lineWidth = 4;

function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function updateCanvasUiMessage(customMessage) {
  particleCountValue.textContent = particleCountInput.value;
  speedControlValue.textContent = `x${speedFactor.toFixed(1)}`;

  if (customMessage) {
    canvasMessage.textContent = customMessage;
    return;
  }

  canvasMessage.textContent = `На сцене ${particleCountInput.value} объектов, скорость анимации x${speedFactor.toFixed(1)}. Изменения применяются сразу во время движения.`;
}

function createParticle(index) {
  const hue = 20 + (index * 17) % 70;
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    radius: 4 + Math.random() * 12,
    vx: (Math.random() - 0.5) * 2.6,
    vy: (Math.random() - 0.5) * 2.6,
    hue,
  };
}

function rebuildParticles(count) {
  particles = Array.from({ length: count }, (_, index) => createParticle(index));
  updateCanvasUiMessage();
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "rgba(7, 28, 53, 0.92)");
  gradient.addColorStop(1, "rgba(10, 95, 136, 0.95)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.arc(120 + i * 180, 80 + i * 30, 45 + i * 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles() {
  particles.forEach((particle) => {
    const dx = pointer.x - particle.x;
    const dy = pointer.y - particle.y;
    const distance = Math.hypot(dx, dy) || 1;

    if (pointer.active && distance < 140) {
      particle.vx -= (dx / distance) * 0.03 * speedFactor;
      particle.vy -= (dy / distance) * 0.03 * speedFactor;
    }

    particle.x += particle.vx * speedFactor;
    particle.y += particle.vy * speedFactor;
    particle.vx *= 0.996;
    particle.vy *= 0.996;

    if (particle.x < -20) particle.x = canvas.width + 20;
    if (particle.x > canvas.width + 20) particle.x = -20;
    if (particle.y < -20) particle.y = canvas.height + 20;
    if (particle.y > canvas.height + 20) particle.y = -20;

    const glow = ctx.createRadialGradient(
      particle.x,
      particle.y,
      particle.radius * 0.2,
      particle.x,
      particle.y,
      particle.radius * 2.8
    );
    glow.addColorStop(0, `hsla(${particle.hue}, 95%, 68%, 0.95)`);
    glow.addColorStop(1, `hsla(${particle.hue}, 95%, 68%, 0)`);

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `hsla(${particle.hue}, 100%, 80%, 0.88)`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawUserSketch() {
  ctx.drawImage(drawingLayer, 0, 0);
}

function animate() {
  animationFrameId = 0;
  drawBackground();
  drawParticles();
  drawUserSketch();

  if (isAnimationRunning) {
    animationFrameId = window.requestAnimationFrame(animate);
  }
}

function ensureAnimationLoop() {
  if (isAnimationRunning && animationFrameId === 0) {
    animationFrameId = window.requestAnimationFrame(animate);
  }
}

canvas.addEventListener("pointermove", (event) => {
  const point = getCanvasPoint(event);
  pointer.x = point.x;
  pointer.y = point.y;
  pointer.active = true;

  if (isDrawMode && isDrawing && lastDrawPoint) {
    drawingCtx.beginPath();
    drawingCtx.moveTo(lastDrawPoint.x, lastDrawPoint.y);
    drawingCtx.lineTo(point.x, point.y);
    drawingCtx.stroke();
    lastDrawPoint = point;
  }
});

canvas.addEventListener("pointerdown", (event) => {
  const point = getCanvasPoint(event);
  pointer.x = point.x;
  pointer.y = point.y;
  pointer.active = true;

  if (!isDrawMode) {
    return;
  }

  isDrawing = true;
  lastDrawPoint = point;
  drawingCtx.beginPath();
  drawingCtx.arc(point.x, point.y, 1.8, 0, Math.PI * 2);
  drawingCtx.fillStyle = "rgba(255, 255, 255, 0.92)";
  drawingCtx.fill();
  updateCanvasUiMessage("Режим рисования включён. Зажмите кнопку мыши и рисуйте поверх анимированной сцены.");
});

canvas.addEventListener("pointerup", () => {
  isDrawing = false;
  lastDrawPoint = null;
});

canvas.addEventListener("pointercancel", () => {
  isDrawing = false;
  lastDrawPoint = null;
});

canvas.addEventListener("pointerleave", () => {
  pointer.active = false;
  isDrawing = false;
  lastDrawPoint = null;
  updateCanvasUiMessage("Курсор покинул сцену. Визуальный слой продолжает работать в оптимизированном цикле.");
});

particleCountInput.addEventListener("input", () => {
  rebuildParticles(Number(particleCountInput.value));
});

speedControlInput.addEventListener("input", () => {
  speedFactor = 0.6 + Number(speedControlInput.value) * 0.28;
  canvasStatus.textContent = `Скорость x${speedFactor.toFixed(1)}`;
  updateCanvasUiMessage();
});

toggleAnimationButton.addEventListener("click", () => {
  isAnimationRunning = !isAnimationRunning;

  if (isAnimationRunning) {
    canvasStatus.textContent = "Анимация активна";
    toggleAnimationButton.textContent = "Пауза";
    ensureAnimationLoop();
  } else {
    canvasStatus.textContent = "Пауза";
    toggleAnimationButton.textContent = "Продолжить";
    window.cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
  }
});

burstButton.addEventListener("click", () => {
  particles.forEach((particle) => {
    particle.vx += (Math.random() - 0.5) * 6;
    particle.vy += (Math.random() - 0.5) * 6;
  });
  updateCanvasUiMessage("Частицы ускорены без перезапуска анимационного цикла.");
});

toggleDrawButton.addEventListener("click", () => {
  isDrawMode = !isDrawMode;
  toggleDrawButton.textContent = `Режим рисования: ${isDrawMode ? "вкл" : "выкл"}`;
  canvas.style.cursor = isDrawMode ? "crosshair" : "default";
  updateCanvasUiMessage(
    isDrawMode
      ? "Режим рисования активирован. Можно рисовать мышью прямо на Canvas."
      : "Режим рисования выключен. Canvas снова работает как интерактивная анимационная сцена."
  );
});

clearDrawingButton.addEventListener("click", () => {
  drawingCtx.clearRect(0, 0, drawingLayer.width, drawingLayer.height);
  updateCanvasUiMessage("Рисунок очищен. Можно продолжить рисование или наблюдать за анимацией.");
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && isAnimationRunning) {
    window.cancelAnimationFrame(animationFrameId);
    animationFrameId = 0;
    canvasStatus.textContent = "Приостановлено во вкладке";
  } else if (!document.hidden && isAnimationRunning) {
    canvasStatus.textContent = "Анимация активна";
    ensureAnimationLoop();
  }
});

rebuildParticles(Number(particleCountInput.value));
updateCanvasUiMessage();
ensureAnimationLoop();

const workerStatus = document.getElementById("workerStatus");
const workerMessage = document.getElementById("workerMessage");
const workerPhase = document.getElementById("workerPhase");
const workerProgress = document.getElementById("workerProgress");
const workerResult = document.getElementById("workerResult");
const workerDuration = document.getElementById("workerDuration");
const iterationsInput = document.getElementById("iterationsInput");
const startWorkerButton = document.getElementById("startWorkerButton");
const cancelWorkerButton = document.getElementById("cancelWorkerButton");

let worker = null;
let taskStartedAt = 0;

function setWorkerIdleState(message) {
  workerStatus.textContent = "Ожидание";
  workerPhase.textContent = "Не запущено";
  workerProgress.textContent = "0%";
  if (message) workerMessage.textContent = message;
  startWorkerButton.disabled = false;
  cancelWorkerButton.disabled = true;
}

function terminateWorker(notify = true) {
  if (worker) {
    worker.terminate();
    worker = null;
  }

  if (notify) {
    workerStatus.textContent = "Остановлено";
    workerPhase.textContent = "Отменено";
  workerMessage.textContent = "Фоновая задача остановлена пользователем.";
  }

  startWorkerButton.disabled = false;
  cancelWorkerButton.disabled = true;
}

if (!window.Worker) {
  workerStatus.textContent = "Не поддерживается";
  workerMessage.textContent = "Этот браузер не поддерживает Web Workers.";
  startWorkerButton.disabled = true;
  cancelWorkerButton.disabled = true;
} else {
  cancelWorkerButton.disabled = true;
}

startWorkerButton.addEventListener("click", () => {
  const iterations = Number(iterationsInput.value);

  if (!Number.isFinite(iterations) || iterations < 10000) {
    workerStatus.textContent = "Ошибка";
    workerPhase.textContent = "Некорректный ввод";
    workerMessage.textContent = "Введите число не меньше 10 000 для корректного запуска клиентского фонового расчёта.";
    return;
  }

  if (worker) {
    terminateWorker(false);
  }

  try {
    worker = new Worker("worker.js");
  } catch (error) {
    workerStatus.textContent = "Ошибка";
    workerPhase.textContent = "Не удалось создать";
    workerMessage.textContent = `Ошибка инициализации Web Worker: ${error.message}`;
    return;
  }

  taskStartedAt = performance.now();
  workerStatus.textContent = "Запущено";
  workerPhase.textContent = "Выполняется";
  workerProgress.textContent = "0%";
  workerResult.textContent = "В процессе...";
  workerDuration.textContent = "-";
  workerMessage.textContent = "Фоновый расчёт запущен в отдельном потоке. Интерфейс клиента остаётся доступным.";
  startWorkerButton.disabled = true;
  cancelWorkerButton.disabled = false;

  worker.onmessage = (event) => {
    const { type, progress, pi, iterations: completedIterations, error } = event.data || {};

    if (type === "progress") {
      workerProgress.textContent = `${progress}%`;
      workerPhase.textContent = "Выполняется";
      workerStatus.textContent = "Работает";
      return;
    }

    if (type === "result") {
      const durationMs = performance.now() - taskStartedAt;
      terminateWorker(false);
      workerMessage.textContent = "Web Worker успешно завершил расчёт и вернул результат без блокировки интерфейса.";
      workerResult.textContent = `${pi.toFixed(8)} (${completedIterations.toLocaleString("ru-RU")} итераций)`;
      workerDuration.textContent = `${(durationMs / 1000).toFixed(2)} с`;
      workerProgress.textContent = "100%";
      workerPhase.textContent = "Завершено";
      workerStatus.textContent = "Успех";
      startWorkerButton.disabled = false;
      cancelWorkerButton.disabled = true;
      return;
    }

    if (type === "error") {
      workerStatus.textContent = "Ошибка";
      workerPhase.textContent = "Сбой";
      workerMessage.textContent = error || "Во время вычисления произошла ошибка.";
      terminateWorker(false);
      startWorkerButton.disabled = false;
      cancelWorkerButton.disabled = true;
    }
  };

  worker.onerror = (event) => {
    workerStatus.textContent = "Ошибка";
    workerPhase.textContent = "Сбой";
    workerMessage.textContent = `Ошибка в воркере: ${event.message}`;
    terminateWorker(false);
  };

  worker.postMessage({ iterations });
});

cancelWorkerButton.addEventListener("click", () => {
  terminateWorker();
});
