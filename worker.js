self.onmessage = (event) => {
  const iterations = Number(event.data?.iterations);

  if (!Number.isFinite(iterations) || iterations <= 0) {
    self.postMessage({
      type: "error",
      error: "Получено некорректное количество итераций.",
    });
    return;
  }

  try {
    let insideCircle = 0;
    const reportEvery = Math.max(100000, Math.floor(iterations / 20));

    for (let i = 1; i <= iterations; i += 1) {
      const x = Math.random();
      const y = Math.random();

      if (x * x + y * y <= 1) {
        insideCircle += 1;
      }

      if (i % reportEvery === 0 || i === iterations) {
        self.postMessage({
          type: "progress",
          progress: Math.min(100, Math.round((i / iterations) * 100)),
        });
      }
    }

    self.postMessage({
      type: "result",
      pi: (4 * insideCircle) / iterations,
      iterations,
    });
  } catch (error) {
    self.postMessage({
      type: "error",
      error: error instanceof Error ? error.message : "Неизвестная ошибка в фоне.",
    });
  }
};
