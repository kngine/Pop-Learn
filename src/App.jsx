import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const TOTAL_BALLOONS = 20;
const ITEMS_PER_SET = 5;
const SET_CLEAR_CELEBRATION_MS = 10000;

const COLORS = {
  red: "#ff7a93",
  blue: "#6ec8ff",
  green: "#7de3a3",
  yellow: "#ffd86a",
  orange: "#ffb36b",
  purple: "#b792ff",
  pink: "#ff95d2",
  brown: "#c49a6c",
  black: "#3d4454",
  cyan: "#5ee7e0"
};

const MIXED_BALLOON_COLORS = Object.values(COLORS);

const MODE_META = {
  numbers: {
    title: "Numbers",
    subtitle: "Pop 1 to 10 in cheerful sets of five.",
    badge: "123",
    buttonClass: "numbers"
  },
  letters: {
    title: "Letters",
    subtitle: "Match uppercase and lowercase balloon letters.",
    badge: "ABC",
    buttonClass: "letters"
  },
  colors: {
    title: "Colors",
    subtitle: "Ten colors — listen and pop the match.",
    badge: "RGB",
    buttonClass: "colors"
  },
  shapes: {
    title: "Shapes",
    subtitle: "Lots of 2D shapes plus a few simple 3D.",
    badge: "★",
    buttonClass: "shapes"
  }
};

const MODE_CONFIG = {
  numbers: {
    sets: [
      ["1", "2", "3", "4", "5"],
      ["6", "7", "8", "9", "10"]
    ],
    createBalloon(item) {
      return {
        label: item,
        spokenLabel: item,
        fill: pickRandomBalloonColor()
      };
    },
    instruction(item) {
      return `Find and pop the number ${item}!`;
    },
    wrong(item, target) {
      return `Oops! That's ${item}. Can you find ${target}?`;
    }
  },
  letters: {
    sets: [
      ["A", "B", "C", "D", "E"],
      ["F", "G", "H", "I", "J"]
    ],
    createBalloon(item, index) {
      return {
        label: index % 2 === 0 ? item : item.toLowerCase(),
        spokenLabel: item,
        fill: pickRandomBalloonColor()
      };
    },
    instruction(item) {
      return `Can you find the letter ${item}?`;
    },
    wrong(item, target) {
      return `Oops! That's the letter ${item}. Can you find ${target}?`;
    }
  },
  colors: {
    sets: [
      ["Red", "Blue", "Green", "Yellow", "Orange"],
      ["Purple", "Pink", "Brown", "Black", "Cyan"]
    ],
    createBalloon(item) {
      return {
        label: item,
        spokenLabel: item,
        fill: COLORS[item.toLowerCase()]
      };
    },
    instruction(item) {
      return `Can you find the ${item} balloon?`;
    },
    wrong(item, target) {
      return `That one is ${item}. Let's look for ${target}!`;
    }
  },
  shapes: {
    sets: [
      ["Square", "Circle", "Triangle", "Star", "Heart"],
      ["Rectangle", "Oval", "Pentagon", "Hexagon", "Diamond"],
      ["Semicircle", "Cylinder", "Cone", "Arrow", "Cross"]
    ],
    createBalloon(item) {
      return {
        label: "",
        spokenLabel: item,
        fill: pickRandomBalloonColor(),
        shape: item
      };
    },
    instruction(item) {
      return `Find and pop the ${item}!`;
    },
    wrong(item, target) {
      return `Nice try! That's a ${item}. Can you pop the ${target}?`;
    }
  }
};

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function shuffle(items) {
  const clone = [...items];
  for (let i = clone.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [clone[i], clone[j]] = [clone[j], clone[i]];
  }
  return clone;
}

function pickRandomBalloonColor() {
  return MIXED_BALLOON_COLORS[Math.floor(Math.random() * MIXED_BALLOON_COLORS.length)];
}

/** Regular polygon inscribed in a circle; startAngleRad = first vertex angle from +x (SVG coords). */
function regularPolygonPoints(cx, cy, radius, sides, startAngleRad = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < sides; i += 1) {
    const a = startAngleRad + (i * 2 * Math.PI) / sides;
    const x = cx + radius * Math.cos(a);
    const y = cy + radius * Math.sin(a);
    pts.push(`${Math.round(x * 100) / 100},${Math.round(y * 100) / 100}`);
  }
  return pts.join(" ");
}

function createShapeSvg(shape) {
  const templates = {
    Square: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="20" y="20" width="60" height="60" rx="8" />
      </svg>
    ),
    Circle: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="30" />
      </svg>
    ),
    Triangle: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,18 82,78 18,78" />
      </svg>
    ),
    Star: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,14 60,38 86,40 66,58 72,84 50,69 28,84 34,58 14,40 40,38" />
      </svg>
    ),
    Heart: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M50 82C25 65 14 51 14 34c0-10 8-18 18-18 8 0 14 4 18 11 4-7 10-11 18-11 10 0 18 8 18 18 0 17-11 31-36 48Z" />
      </svg>
    ),
    Rectangle: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="15" y="32" width="70" height="36" rx="6" />
      </svg>
    ),
    Oval: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <ellipse cx="50" cy="50" rx="38" ry="22" />
      </svg>
    ),
    Pentagon: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points={regularPolygonPoints(50, 50, 28, 5)} />
      </svg>
    ),
    Hexagon: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points={regularPolygonPoints(50, 50, 28, 6)} />
      </svg>
    ),
    Diamond: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,14 84,50 50,86 16,50" />
      </svg>
    ),
    Semicircle: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M 18 58 A 32 32 0 1 1 82 58 Z" />
      </svg>
    ),
    Cylinder: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <ellipse cx="50" cy="28" rx="26" ry="10" />
        <path d="M24 28v36c0 6 12 10 26 10s26-4 26-10V28" fillOpacity="0.75" />
        <ellipse cx="50" cy="64" rx="26" ry="10" fillOpacity="0.45" />
      </svg>
    ),
    Cone: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,18 82,72 18,72" />
        <ellipse cx="50" cy="72" rx="32" ry="9" fillOpacity="0.5" />
      </svg>
    ),
    Arrow: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,14 72,42 58,42 58,86 42,86 42,42 28,42" />
      </svg>
    ),
    Cross: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <rect x="38" y="18" width="24" height="64" rx="4" />
        <rect x="18" y="38" width="64" height="24" rx="4" />
      </svg>
    ),
    Parallelogram: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="18,30 72,22 82,70 28,78" />
      </svg>
    ),
    Trapezoid: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="18,68 82,68 70,30 30,30" />
      </svg>
    ),
    Rhombus: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,20 78,50 50,80 22,50" />
      </svg>
    ),
    Kite: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="50,18 70,58 50,84 30,58" />
      </svg>
    ),
    Crescent: (
      <svg className="shape-icon shape-icon--evenodd" viewBox="0 0 100 100" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M 58 22 A 30 30 0 1 1 58 78 A 24 24 0 1 0 58 22"
        />
      </svg>
    ),
    Octagon: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points={regularPolygonPoints(50, 50, 27, 8)} />
      </svg>
    ),
    Chevron: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <polygon points="18,22 48,50 18,78 30,78 58,50 30,22" />
        <polygon points="42,22 72,50 42,78 54,78 82,50 54,22" />
      </svg>
    ),
    Ring: (
      <svg className="shape-icon shape-icon--ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="26" fill="none" strokeWidth="14" />
      </svg>
    ),
    Sector: (
      <svg className="shape-icon" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M 50 50 L 50 22 A 28 28 0 0 1 78 50 Z" />
      </svg>
    ),
    Arc: (
      <svg className="shape-icon shape-icon--arc" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M 18 72 A 38 38 0 0 0 82 72" fill="none" strokeWidth="14" strokeLinecap="round" />
      </svg>
    )
  };

  return templates[shape] || null;
}

function buildOrder(items) {
  return shuffle(items);
}

function buildBalloonSlots(total) {
  const columns = 5;
  const rows = Math.ceil(total / columns);
  const leftStart = 9;
  // Slightly tighter than balloon width to allow gentle overlap.
  const leftStep = 15.8;
  const topStart = 12;
  const topStep = rows > 1 ? 60 / (rows - 1) : 0;

  const slots = [];
  for (let index = 0; index < total; index += 1) {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const rowOffset = row % 2 === 0 ? -2.2 : 2.2;
    const waveOffset = Math.sin((column / Math.max(columns - 1, 1)) * Math.PI) * 2.4;
    const jitterX = randomBetween(-1.1, 1.1);
    const jitterY = randomBetween(-1.8, 1.8);
    const left = leftStart + column * leftStep + rowOffset + jitterX;
    const top = topStart + row * topStep + waveOffset + jitterY;
    slots.push({
      left: Math.max(4, Math.min(88, left)),
      top: Math.max(10, Math.min(78, top))
    });
  }

  return shuffle(slots);
}

function createBalloonDistribution(mode, setIndex) {
  const config = MODE_CONFIG[mode];
  const set = config.sets[setIndex];
  const slots = buildBalloonSlots(TOTAL_BALLOONS);

  return shuffle(
    Array.from({ length: TOTAL_BALLOONS }, (_, index) => {
      const item = set[index % ITEMS_PER_SET];
      const slot = slots[index];
      return {
        id: `${mode}-${setIndex}-${Date.now()}-${index}-${Math.round(Math.random() * 10000)}`,
        item,
        left: slot.left,
        top: slot.top,
        rotation: randomBetween(-5, 5),
        ...config.createBalloon(item, index)
      };
    })
  );
}

function spawnParticles(x, y, color) {
  return Array.from({ length: 10 }, (_, index) => ({
    id: `${Date.now()}-${index}-${Math.round(Math.random() * 10000)}`,
    x,
    y,
    color,
    dx: `${randomBetween(-70, 70)}px`,
    dy: `${randomBetween(-80, 40)}px`
  }));
}

function useSpeech() {
  return useCallback((text, options = {}) => {
    if (!("speechSynthesis" in window)) {
      return false;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = options.pitch ?? 1.25;
    utterance.rate = options.rate ?? 0.95;
    utterance.lang = options.lang ?? "en-US";
    window.speechSynthesis.speak(utterance);
    return true;
  }, []);
}

function usePopAudio() {
  const audioContextRef = useRef(null);

  return useCallback((success = true) => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContextClass();
    }

    const context = audioContextRef.current;
    if (context.state === "suspended") {
      context.resume().catch(() => {});
    }

    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    oscillator.type = success ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(success ? 760 : 380, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      success ? 240 : 280,
      context.currentTime + 0.18
    );

    gainNode.gain.setValueAtTime(0.001, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.22);
  }, []);
}

export default function App() {
  const boardRef = useRef(null);
  const confettiFullRef = useRef(null);
  const celebrationTimeoutsRef = useRef([]);
  const particleCleanupRef = useRef(null);

  const [hasStarted, setHasStarted] = useState(false);
  const [mode, setMode] = useState("numbers");
  const [setIndex, setSetIndex] = useState(0);
  const [order, setOrder] = useState(() => buildOrder(MODE_CONFIG.numbers.sets[0]));
  const [targetIndex, setTargetIndex] = useState(0);
  const [balloons, setBalloons] = useState(() => createBalloonDistribution("numbers", 0));
  const [feedback, setFeedback] = useState("Tap a balloon, hear the clue, and celebrate each correct pop.");
  const [burstParticles, setBurstParticles] = useState([]);
  const [poppingIds, setPoppingIds] = useState([]);
  const [wrongIds, setWrongIds] = useState([]);
  const [completedCount, setCompletedCount] = useState(0);
  const [celebrationFlash, setCelebrationFlash] = useState(false);
  const [overlayStars, setOverlayStars] = useState([]);

  const speak = useSpeech();
  const playPopAudio = usePopAudio();

  const config = MODE_CONFIG[mode];
  const currentTarget = order[targetIndex];
  const instruction = hasStarted
    ? config.instruction(currentTarget)
    : "Choose a mode to start your balloon adventure!";

  const progressDots = useMemo(
    () =>
      order.map((item, index) => ({
        item,
        active: currentTarget === item,
        done: index < targetIndex
      })),
    [currentTarget, order, targetIndex]
  );

  const prepareRound = useCallback((nextMode, nextSetIndex = 0) => {
    const nextSet = MODE_CONFIG[nextMode].sets[nextSetIndex];
    const nextOrder = buildOrder(nextSet);
    setMode(nextMode);
    setSetIndex(nextSetIndex);
    setOrder(nextOrder);
    setTargetIndex(0);
    setBalloons(createBalloonDistribution(nextMode, nextSetIndex));
    setFeedback("Pop the matching balloon to unlock the next challenge!");
    setBurstParticles([]);
    setOverlayStars([]);
    setCelebrationFlash(false);
    setPoppingIds([]);
    setWrongIds([]);
    return nextOrder[0];
  }, []);

  const clearCelebrationTimers = useCallback(() => {
    celebrationTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    celebrationTimeoutsRef.current = [];
  }, []);

  const pushCelebrationTimeout = useCallback((fn, ms) => {
    const id = window.setTimeout(fn, ms);
    celebrationTimeoutsRef.current.push(id);
    return id;
  }, []);

  const triggerBigSetCelebration = useCallback(() => {
    clearCelebrationTimers();
    setCelebrationFlash(true);
    pushCelebrationTimeout(() => setCelebrationFlash(false), 900);

    const sizeFullCanvas = () => {
      const canvas = confettiFullRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    sizeFullCanvas();

    const launchWave = () => {
      if (!window.ConfettiGenerator) {
        return null;
      }
      return new window.ConfettiGenerator({
        target: "confetti-canvas-full",
        max: 190,
        size: 2.2,
        rotate: true,
        clock: 26,
        props: ["circle", "square", "triangle", "line"],
        colors: [
          [255, 122, 147],
          [110, 200, 255],
          [125, 227, 163],
          [255, 216, 106],
          [183, 146, 255],
          [255, 140, 180],
          [120, 240, 200]
        ]
      });
    };

    if (!window.ConfettiGenerator || !confettiFullRef.current) {
      setOverlayStars(
        Array.from({ length: 48 }, (_, index) => ({
          id: `${Date.now()}-${index}`,
          left: `${Math.random() * 92 + 4}%`,
          top: `${Math.random() * 70 + 5}%`,
          delay: `${index * 25}ms`
        }))
      );
      pushCelebrationTimeout(() => setOverlayStars([]), 2400);
      return;
    }

    const first = launchWave();
    if (first) {
      first.render();
      pushCelebrationTimeout(() => {
        first.clear();
        const second = launchWave();
        if (second) {
          second.render();
          pushCelebrationTimeout(() => second.clear(), SET_CLEAR_CELEBRATION_MS);
        }
      }, 480);
    }
  }, [clearCelebrationTimers, pushCelebrationTimeout]);

  useEffect(() => {
    return () => {
      clearCelebrationTimers();
      if (particleCleanupRef.current) {
        window.clearTimeout(particleCleanupRef.current);
      }
    };
  }, [clearCelebrationTimers]);

  useEffect(() => {
    const resizeFull = () => {
      const canvas = confettiFullRef.current;
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeFull();
    window.addEventListener("resize", resizeFull);
    return () => window.removeEventListener("resize", resizeFull);
  }, []);

  const handleStart = useCallback(
    (nextMode) => {
      setHasStarted(true);
      const firstTarget = prepareRound(nextMode, 0);
      window.setTimeout(() => {
        speak(MODE_CONFIG[nextMode].instruction(firstTarget));
      }, 120);
    },
    [prepareRound, speak]
  );

  const handleReshuffle = useCallback(() => {
    const nextSetIndex = (setIndex + 1) % config.sets.length;
    const firstTarget = prepareRound(mode, nextSetIndex);
    setFeedback("Fresh balloons are floating in!");
    const nextInstruction = MODE_CONFIG[mode].instruction(firstTarget);
    speak(nextInstruction);
  }, [config.sets.length, mode, prepareRound, setIndex, speak]);

  const handleSpeak = useCallback(() => {
    const spoken = speak(instruction);
    if (!spoken) {
      setFeedback("Speech isn't available here, but you can still keep popping!");
    }
  }, [instruction, speak]);

  useEffect(() => {
    if (!hasStarted || poppingIds.length > 0) {
      return;
    }

    if (balloons.length === 0) {
      setBalloons(createBalloonDistribution(mode, setIndex));
      setFeedback("Fresh balloons floated in so you can keep going!");
    }
  }, [balloons, hasStarted, mode, poppingIds.length, setIndex]);

  const handleBalloonPop = useCallback(
    (balloon, event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const boardRect = boardRef.current?.getBoundingClientRect();
      const centerX = rect.left - (boardRect?.left || 0) + rect.width / 2;
      const centerY = rect.top - (boardRect?.top || 0) + rect.height / 2;
      const isCorrect = balloon.item.toUpperCase() === currentTarget.toUpperCase();

      if (isCorrect) {
        playPopAudio(true);
        setPoppingIds((value) => [...value, balloon.id]);
        setFeedback(`Yay! You found ${balloon.spokenLabel}!`);
        setBurstParticles(spawnParticles(centerX, centerY, balloon.fill));

        if (particleCleanupRef.current) {
          window.clearTimeout(particleCleanupRef.current);
        }
        particleCleanupRef.current = window.setTimeout(() => {
          setBurstParticles([]);
        }, 700);

        window.setTimeout(() => {
          const balloonsAfterPop = balloons.filter((entry) => entry.id !== balloon.id);
          setBalloons(balloonsAfterPop);
          setPoppingIds((value) => value.filter((id) => id !== balloon.id));
          const remainingForTarget = balloonsAfterPop.filter(
            (entry) => entry.item.toUpperCase() === currentTarget.toUpperCase()
          ).length;

          if (remainingForTarget > 0) {
            setFeedback(
              `Great! Pop ${remainingForTarget} more ${currentTarget} balloon${
                remainingForTarget > 1 ? "s" : ""
              } to move on.`
            );
            speak(config.instruction(currentTarget));
            return;
          }

          const nextTargetIndex = targetIndex + 1;
          const setFinished = nextTargetIndex >= order.length;

          if (setFinished) {
            setCompletedCount((value) => value + 1);
            setFeedback("You cleared the whole set! Amazing!");
            triggerBigSetCelebration();
            speak("Hooray! You cleared the set! Awesome job!", {
              pitch: 1.45,
              rate: 1.03
            });
            const nextSetIndex = (setIndex + 1) % config.sets.length;
            window.setTimeout(() => {
              const firstTarget = prepareRound(mode, nextSetIndex);
              speak(MODE_CONFIG[mode].instruction(firstTarget));
            }, 10000);
            return;
          }

          setTargetIndex(nextTargetIndex);
          speak(config.instruction(order[nextTargetIndex]));
        }, 240);

        return;
      }

      playPopAudio(false);
      setFeedback(config.wrong(balloon.spokenLabel || balloon.item, currentTarget));
      setWrongIds((value) => [...value, balloon.id]);
      window.setTimeout(() => {
        setWrongIds((value) => value.filter((id) => id !== balloon.id));
      }, 300);
    },
    [balloons, config, currentTarget, mode, order, playPopAudio, prepareRound, setIndex, speak, targetIndex, triggerBigSetCelebration]
  );

  if (!hasStarted) {
    return (
      <div className="landing-shell">
        <div className="landing-card">
          <p className="eyebrow">Pop &amp; Learn</p>
          <h1>Kids&apos; Adventure</h1>
          <p className="landing-subtitle">Pick a mode</p>
          <div className="start-grid">
            {Object.entries(MODE_META).map(([modeKey, meta]) => (
              <button
                key={modeKey}
                className={`start-option ${meta.buttonClass}`}
                type="button"
                onClick={() => handleStart(modeKey)}
              >
                <span className="start-badge">{meta.badge}</span>
                <strong>{meta.title}</strong>
                <span>{meta.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-block">
          <p className="eyebrow">Pop &amp; Learn</p>
          <h1>Kids&apos; Adventure</h1>
        </div>
        <div className="mode-chip">{`${MODE_META[mode].title} Mode`}</div>
      </header>

      <section className="instruction-panel">
        <div>
          <p className="panel-label">Instructor</p>
          <h2>{instruction}</h2>
          <p className="feedback-text">{feedback}</p>
        </div>
        <div className="instruction-actions">
          <button className="pill-button" type="button" onClick={handleSpeak}>
            Speak
          </button>
          <button className="pill-button secondary" type="button" onClick={handleReshuffle}>
            New Set
          </button>
        </div>
      </section>

      <section className="hud-panel">
        <div className="mode-panel">
          {Object.entries(MODE_META).map(([modeKey, meta]) => (
            <button
              key={modeKey}
              className={`mode-button ${meta.buttonClass} ${mode === modeKey ? "active" : ""}`}
              type="button"
              onClick={() => handleStart(modeKey)}
            >
              {meta.title}
            </button>
          ))}
        </div>

        <div className="progress-panel" aria-label="Current target progress">
          {progressDots.map((dot) => (
            <span
              key={dot.item}
              className={`progress-dot ${dot.active ? "active" : ""} ${dot.done ? "done" : ""}`}
            >
              {dot.item}
            </span>
          ))}
          <span className="completion-pill">Sets cleared: {completedCount}</span>
        </div>
      </section>

      <main className="game-board-wrapper">
        <div className="cloud cloud-left" />
        <div className="cloud cloud-right" />
        <div className="sparkle-layer">
          {burstParticles.map((particle) => (
            <span
              key={particle.id}
              className="particle"
              style={{
                left: particle.x,
                top: particle.y,
                background: particle.color,
                "--dx": particle.dx,
                "--dy": particle.dy
              }}
            />
          ))}
        </div>

        <div className="game-board" ref={boardRef} aria-live="polite">
          {balloons.map((balloon, index) => {
            return (
              <button
                key={balloon.id}
                type="button"
                className={[
                  "balloon",
                  poppingIds.includes(balloon.id) ? "is-popping" : "",
                  wrongIds.includes(balloon.id) ? "wrong-pop" : ""
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-label={`Balloon showing ${balloon.spokenLabel || balloon.item}`}
                style={{
                  left: `${balloon.left}%`,
                  top: `${balloon.top}%`,
                  "--balloon-rotation": `${balloon.rotation}deg`,
                  "--balloon-fill": balloon.fill
                }}
                onClick={(event) => handleBalloonPop(balloon, event)}
              >
                <div className="balloon-shape">
                  {balloon.shape ? (
                    createShapeSvg(balloon.shape)
                  ) : (
                    <div className="balloon-label">{balloon.label}</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </main>

      <canvas
        id="confetti-canvas-full"
        ref={confettiFullRef}
        className="confetti-canvas-fullscreen"
        aria-hidden
      />
      {celebrationFlash ? <div className="celebration-flash" aria-hidden /> : null}
      {overlayStars.length > 0 ? (
        <div className="celebration-stars-overlay" aria-hidden>
          {overlayStars.map((star) => (
            <div
              key={star.id}
              className="celebration-star celebration-star--overlay"
              style={{
                left: star.left,
                top: star.top,
                animationDelay: star.delay
              }}
            >
              ★
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
