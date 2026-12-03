import { useCallback, useEffect, useRef, useState } from "react";
import "./PachinkoPage.css";

const WIDTH = 360;
const HEIGHT = 570;
const BET_OPTIONS = [1, 5, 10, 20, 50];
const STORAGE_KEY = "portfolio-slot-credits";
const MULTIPLIERS = [0, 1, 2, 3, 5, 3, 2, 1, 0];

function readCredits() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === null) return 500;
    const value = Number(saved);
    return Number.isSafeInteger(value) && value >= 0 ? value : 500;
  } catch {
    return 500;
  }
}

const PEGS = Array.from({ length: 9 }, (_, row) => {
  const count = row % 2 === 0 ? 8 : 7;
  const gap = 40;
  const start = (WIDTH - (count - 1) * gap) / 2;
  return Array.from({ length: count }, (_, col) => ({
    x: start + col * gap,
    y: 104 + row * 39,
    radius: 5,
  }));
}).flat();

function drawBoard(context, balls, time) {
  const background = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  background.addColorStop(0, "#111a3b");
  background.addColorStop(0.55, "#182552");
  background.addColorStop(1, "#10182f");
  context.fillStyle = background;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.fillStyle = "rgba(255,255,255,.035)";
  for (let y = 0; y < HEIGHT; y += 4) {
    context.fillRect(0, y, WIDTH, 1);
  }

  context.save();
  context.shadowColor = "rgba(37, 223, 237, .45)";
  context.shadowBlur = 18;
  context.strokeStyle = "#55d7e7";
  context.lineWidth = 2;
  context.strokeRect(10, 10, WIDTH - 20, HEIGHT - 20);
  context.restore();

  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "800 13px system-ui, sans-serif";
  context.fillStyle = "#90a7d9";
  context.fillText("DOLDOL PACHINKO", WIDTH / 2, 43);
  context.fillStyle = "#f3cb70";
  context.font = "700 11px system-ui, sans-serif";
  context.fillText("FIND THE LUCKY POCKET", WIDTH / 2, 66);

  PEGS.forEach((peg, index) => {
    const pulse = 0.5 + Math.sin(time / 500 + index * 0.75) * 0.08;
    const pegGlow = context.createRadialGradient(peg.x - 1.5, peg.y - 1.5, 0, peg.x, peg.y, 8);
    pegGlow.addColorStop(0, "#ffffff");
    pegGlow.addColorStop(0.4, "#bdf8ff");
    pegGlow.addColorStop(1, "#5db6dc");
    context.save();
    context.globalAlpha = pulse;
    context.shadowColor = "#5ce7f2";
    context.shadowBlur = 7;
    context.fillStyle = pegGlow;
    context.beginPath();
    context.arc(peg.x, peg.y, peg.radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  });

  const laneTop = 478;
  const laneBottom = 535;
  const laneLeft = 18;
  const laneWidth = (WIDTH - laneLeft * 2) / MULTIPLIERS.length;
  context.fillStyle = "rgba(6, 12, 30, .72)";
  context.fillRect(laneLeft, laneTop, WIDTH - laneLeft * 2, laneBottom - laneTop);
  for (let index = 0; index <= MULTIPLIERS.length; index += 1) {
    const x = laneLeft + laneWidth * index;
    context.strokeStyle = "rgba(119, 199, 235, .62)";
    context.lineWidth = index === 0 || index === MULTIPLIERS.length ? 2 : 1.5;
    context.beginPath();
    context.moveTo(x, laneTop);
    context.lineTo(x, laneBottom);
    context.stroke();
  }

  MULTIPLIERS.forEach((multiplier, index) => {
    const x = laneLeft + laneWidth * (index + 0.5);
    const jackpot = multiplier === 5;
    context.save();
    context.fillStyle = jackpot ? "#ffd76a" : multiplier === 0 ? "#8791aa" : "#94e8ee";
    context.font = jackpot ? "900 13px system-ui, sans-serif" : "800 11px system-ui, sans-serif";
    context.fillText(`${multiplier}x`, x, laneTop + 26);
    context.font = "600 8px system-ui, sans-serif";
    context.fillStyle = "#aebbd4";
    context.fillText("PAYOUT", x, laneTop + 43);
    context.restore();
  });

  balls.forEach((ball) => {
    const glow = context.createRadialGradient(ball.x - 2, ball.y - 3, 1, ball.x, ball.y, 12);
    glow.addColorStop(0, "#fff7d1");
    glow.addColorStop(0.45, "#ffd459");
    glow.addColorStop(1, "#ec8b32");
    context.save();
    context.shadowColor = "#ffc44e";
    context.shadowBlur = 16;
    context.fillStyle = glow;
    context.beginPath();
    context.arc(ball.x, ball.y, 7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  });
}

export default function PachinkoPage() {
  const [credits, setCredits] = useState(readCredits);
  const [bet, setBet] = useState(10);
  const [inFlight, setInFlight] = useState(false);
  const [message, setMessage] = useState("玉を打ち出して、入賞口を狙おう！");
  const [history, setHistory] = useState([]);
  const canvasRef = useRef(null);
  const ballsRef = useRef([]);
  const creditsRef = useRef(credits);
  const payoutRef = useRef(() => {});

  creditsRef.current = credits;

  const finishBall = useCallback((multiplier, wager) => {
    const payout = multiplier * wager;
    const updatedCredits = creditsRef.current + payout;
    creditsRef.current = updatedCredits;
    setCredits(updatedCredits);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(updatedCredits));
    } catch {
      // Keep the current game playable even if browser storage is unavailable.
    }

    setMessage(
      payout > 0
        ? `入賞！ ${multiplier}倍で +${payout}コイン（BET ${wager}）`
        : "今回はハズレ。次の玉で再挑戦！",
    );
    setHistory((items) => [
      { id: Date.now() + Math.random(), multiplier, payout, wager },
      ...items,
    ].slice(0, 5));
    setInFlight(false);
  }, []);

  payoutRef.current = finishBall;

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return undefined;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * pixelRatio;
    canvas.height = HEIGHT * pixelRatio;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    let frameId = 0;
    let previousTime = 0;
    const animate = (time) => {
      const step = previousTime ? Math.min((time - previousTime) / 16.67, 2) : 1;
      previousTime = time;
      const balls = ballsRef.current;

      balls.forEach((ball) => {
        ball.vy += 0.17 * step;
        ball.vx *= 0.999;
        ball.x += ball.vx * step;
        ball.y += ball.vy * step;

        if (ball.x < 18) {
          ball.x = 18;
          ball.vx = Math.abs(ball.vx) * 0.78;
        } else if (ball.x > WIDTH - 18) {
          ball.x = WIDTH - 18;
          ball.vx = -Math.abs(ball.vx) * 0.78;
        }

        for (const peg of PEGS) {
          const dx = ball.x - peg.x;
          const dy = ball.y - peg.y;
          const distance = Math.hypot(dx, dy);
          const minDistance = peg.radius + 7;
          if (distance > 0 && distance < minDistance) {
            const nx = dx / distance;
            const ny = dy / distance;
            const dot = ball.vx * nx + ball.vy * ny;
            ball.x = peg.x + nx * (minDistance + 0.4);
            ball.y = peg.y + ny * (minDistance + 0.4);
            if (dot < 0) {
              ball.vx = (ball.vx - 1.7 * dot * nx) * 0.82;
              ball.vy = (ball.vy - 1.7 * dot * ny) * 0.82;
            }
            ball.vx += nx * 0.58 + (Math.random() - 0.5) * 0.4;
          }
        }

        if (ball.y >= 486 && !ball.settled) {
          ball.settled = true;
          const laneWidth = (WIDTH - 36) / MULTIPLIERS.length;
          const lane = Math.max(0, Math.min(
            MULTIPLIERS.length - 1,
            Math.floor((ball.x - 18) / laneWidth),
          ));
          ballsRef.current = ballsRef.current.filter((activeBall) => activeBall !== ball);
          payoutRef.current(MULTIPLIERS[lane], ball.wager);
        }
      });

      drawBoard(context, ballsRef.current, time);
      frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  const launchBall = () => {
    if (inFlight || creditsRef.current < bet) return;
    const wager = bet;
    const updatedCredits = creditsRef.current - wager;
    creditsRef.current = updatedCredits;
    setCredits(updatedCredits);
    try {
      window.localStorage.setItem(STORAGE_KEY, String(updatedCredits));
    } catch {
      // Keep the current game playable even if browser storage is unavailable.
    }
    ballsRef.current.push({
      x: WIDTH / 2 + (Math.random() - 0.5) * 18,
      y: 83,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 0.8,
      wager,
      settled: false,
    });
    setMessage("玉が盤面を落下中…");
    setInFlight(true);
  };

  return (
    <div className="pachinko-page">
      <header className="pachinko-header">
        <a className="pachinko-brand" href="./">doldol <span>ARCADE</span></a>
        <nav aria-label="ゲーム">
          <a href="?page=slot">スロット</a>
          <a href="?page=tetris">ブロックパズル</a>
        </nav>
      </header>

      <main className="pachinko-main">
        <section className="pachinko-intro">
          <p className="pachinko-eyebrow">ARCADE GAME / PACHINKO</p>
          <h1>釘を抜けて、入賞口へ。</h1>
          <p>玉を打ち出し、釘に弾かれながら落ちる先を見守ろう。遊び用コインだけで楽しめます。</p>
        </section>

        <section className="pachinko-game" aria-label="パチンコゲーム">
          <div className="pachinko-machine">
            <div className="pachinko-board-wrap">
              <canvas
                ref={canvasRef}
                className="pachinko-board"
                role="img"
                aria-label="釘が並ぶパチンコ盤。下部の入賞口には0倍から5倍の倍率があります。"
              />
            </div>
            <div className="pachinko-launcher">
              <div className="pachinko-bet-controls">
                <span className="pachinko-bet-label">BET / 1玉</span>
                <div className="pachinko-bet-options" role="group" aria-label="1玉あたりのBET額">
                  {BET_OPTIONS.map((option) => (
                    <button
                      type="button"
                      className={bet === option ? "is-selected" : ""}
                      key={option}
                      aria-pressed={bet === option}
                      disabled={inFlight}
                      onClick={() => setBet(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <span className="pachinko-rate-label">
                  {bet <= 5 ? "LOW RATE" : bet >= 20 ? "HIGH RATE" : "STANDARD RATE"}
                </span>
              </div>
              <div className="pachinko-launcher-action">
                <span>投入額 <strong>{bet}<small> COIN</small></strong></span>
                <button
                  type="button"
                  className="pachinko-launch-button"
                  onClick={launchBall}
                  disabled={inFlight || credits < bet}
                >
                  {inFlight ? "玉が落下中…" : credits < bet ? "コイン不足" : "玉を打ち出す"}
                  {!inFlight && credits >= bet && <span aria-hidden="true"> ↗</span>}
                </button>
              </div>
            </div>
          </div>

          <aside className="pachinko-info">
            <div className="pachinko-credit-card">
              <span>所持コイン</span>
              <strong>{credits.toLocaleString()}<small> COIN</small></strong>
              <p>スロットとコインを共有しています</p>
            </div>

            <div className="pachinko-result" role="status" aria-live="polite">
              <span className="pachinko-result-label">PLAY RESULT</span>
              <strong>{message}</strong>
            </div>

            <div className="pachinko-payout-card">
              <h2>入賞口の倍率</h2>
              <div className="pachinko-multiplier-row" aria-label="左から0倍、1倍、2倍、3倍、5倍、3倍、2倍、1倍、0倍">
                {MULTIPLIERS.map((multiplier, index) => (
                  <span className={multiplier === 5 ? "is-jackpot" : ""} key={`${multiplier}-${index}`}>
                    {multiplier}<small>×</small>
                  </span>
                ))}
              </div>
              <p>選んだBET額に倍率を掛けたコインが払い戻されます。中央の5倍が最大当たりです。</p>
            </div>

            <div className="pachinko-history">
              <h2>最近の結果</h2>
              {history.length === 0 ? (
                <p className="pachinko-empty">まだ結果はありません</p>
              ) : (
                <ol>
                  {history.map((item) => (
                    <li key={item.id}>
                      <span>{item.wager}BET · {item.multiplier}倍ポケット</span>
                      <strong>{item.payout > 0 ? `+${item.payout}` : "ハズレ"}</strong>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </aside>
        </section>
      </main>

      <footer className="pachinko-footer">
        <a href="./?page=slot">← スロットへ</a>
        <span>コインはブラウザー内に保存されます</span>
      </footer>
    </div>
  );
}
