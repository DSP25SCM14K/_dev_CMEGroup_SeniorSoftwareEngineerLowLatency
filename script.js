const rotatingText = document.querySelector("#rotating-text");
const phrases = [
  "tick-to-book latency across feed-handler stages",
  "JNI and direct-buffer handoffs without copy waste",
  "A/B feed arbitration and replay recovery paths",
  "GC jitter through allocation-free Java hot paths",
  "NUMA-local memory and pinned execution threads",
];

let phraseIndex = 0;

function cyclePhrase() {
  if (!rotatingText) {
    return;
  }

  phraseIndex = (phraseIndex + 1) % phrases.length;
  rotatingText.animate(
    [
      { opacity: 1, transform: "translateY(0)" },
      { opacity: 0, transform: "translateY(-8px)" },
    ],
    { duration: 220, easing: "ease-in", fill: "forwards" },
  ).onfinish = () => {
    rotatingText.textContent = phrases[phraseIndex];
    rotatingText.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 280, easing: "ease-out", fill: "forwards" },
    );
  };
}

setInterval(cyclePhrase, 2600);

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);

document.querySelectorAll(".reveal").forEach((element) => {
  revealObserver.observe(element);
});

const metricObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      const valueElement = entry.target.querySelector("[data-count]");
      if (!valueElement) {
        return;
      }

      const target = Number(valueElement.dataset.count || "0");
      const duration = 1100;
      const start = performance.now();

      function update(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        valueElement.textContent = String(Math.round(target * eased));
        if (progress < 1) {
          requestAnimationFrame(update);
        }
      }

      requestAnimationFrame(update);
      metricObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.45 },
);

document.querySelectorAll(".metric").forEach((metric) => {
  metricObserver.observe(metric);
});

const filterButtons = document.querySelectorAll(".filter-button");
const projectCards = document.querySelectorAll(".project-card");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");

    projectCards.forEach((card) => {
      const matches = filter === "all" || card.dataset.category === filter;
      card.classList.toggle("hidden", !matches);
    });
  });
});

const tiltCards = document.querySelectorAll("[data-tilt]");

tiltCards.forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(900px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
  });

  card.addEventListener("pointerleave", () => {
    card.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
  });
});

const canvas = document.querySelector("#packet-canvas");
const context = canvas ? canvas.getContext("2d") : null;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const packets = [];
let animationFrame = 0;

function resizeCanvas() {
  if (!canvas || !context) {
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * pixelRatio);
  canvas.height = Math.floor(window.innerHeight * pixelRatio);
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function seedPackets() {
  packets.length = 0;
  const count = Math.min(120, Math.max(52, Math.round(window.innerWidth / 14)));

  for (let index = 0; index < count; index += 1) {
    packets.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      speed: 1.1 + Math.random() * 2.4,
      lane: Math.floor(Math.random() * 7),
      pulse: Math.random() * Math.PI * 2,
      width: 14 + Math.random() * 36,
      color: Math.random() > 0.68 ? "255, 177, 59" : Math.random() > 0.42 ? "46, 232, 255" : "119, 255, 143",
    });
  }
}

function drawPackets() {
  if (!canvas || !context) {
    return;
  }

  context.clearRect(0, 0, window.innerWidth, window.innerHeight);

  const baseY = window.innerHeight * 0.2;
  for (let lane = 0; lane < 7; lane += 1) {
    const y = baseY + lane * 74;
    context.strokeStyle = `rgba(175, 220, 216, ${0.045 + lane * 0.004})`;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(window.innerWidth, y + Math.sin(Date.now() / 1100 + lane) * 5);
    context.stroke();
  }

  packets.forEach((packet) => {
    const y = baseY + packet.lane * 74 + Math.sin(packet.pulse) * 12;
    packet.x += packet.speed;
    packet.pulse += 0.032;

    if (packet.x > window.innerWidth + 80) {
      packet.x = -120;
      packet.lane = Math.floor(Math.random() * 7);
      packet.speed = 1.1 + Math.random() * 2.4;
      packet.width = 14 + Math.random() * 36;
    }

    const gradient = context.createLinearGradient(packet.x, y, packet.x + packet.width, y);
    gradient.addColorStop(0, `rgba(${packet.color}, 0)`);
    gradient.addColorStop(0.45, `rgba(${packet.color}, 0.32)`);
    gradient.addColorStop(1, `rgba(${packet.color}, 0.72)`);

    context.strokeStyle = gradient;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(packet.x, y);
    context.lineTo(packet.x + packet.width, y);
    context.stroke();

    context.fillStyle = `rgba(${packet.color}, 0.62)`;
    context.beginPath();
    context.arc(packet.x + packet.width, y, 2.2, 0, Math.PI * 2);
    context.fill();
  });

  const traceY = window.innerHeight * 0.78;
  context.strokeStyle = "rgba(46, 232, 255, 0.16)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, traceY);
  for (let x = 0; x <= window.innerWidth; x += 32) {
    const spike = Math.sin(x * 0.05 + Date.now() * 0.004) > 0.92 ? -28 : Math.sin(x * 0.02 + Date.now() * 0.001) * 9;
    context.lineTo(x, traceY + spike);
  }
  context.stroke();

  if (!prefersReducedMotion) {
    animationFrame = requestAnimationFrame(drawPackets);
  }
}

if (canvas && context) {
  resizeCanvas();
  seedPackets();
  drawPackets();
  window.addEventListener("resize", () => {
    cancelAnimationFrame(animationFrame);
    resizeCanvas();
    seedPackets();
    drawPackets();
  });
}
