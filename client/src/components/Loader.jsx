import { useEffect, useState } from "react";
import "./Loader.css";

// Two slightly different strokes, so the heart looks sketched by hand
const HEART_A =
  "M50 86C22 64 10 48 10 32C10 20 19 12 30 12C39 12 46 17 50 25C54 17 61 12 70 12C81 12 90 20 90 32C90 48 78 64 50 86Z";
const HEART_B =
  "M50 84C24 63 12 47 12 33C12 22 20 14 30 14C38 14 45 19 50 27C55 19 62 14 70 14C80 14 88 22 88 33C88 47 76 63 50 84Z";

// Tiny ink dots that drift away from the outline: where they start, and where they go
const SPARKS = [
  { x: 22, y: 8, dx: -8, dy: -8 },
  { x: 50, y: 10, dx: 0, dy: -10 },
  { x: 78, y: 8, dx: 8, dy: -8 },
  { x: 6, y: 38, dx: -10, dy: -2 },
  { x: 94, y: 38, dx: 10, dy: -2 },
  { x: 22, y: 70, dx: -8, dy: 8 },
  { x: 78, y: 70, dx: 8, dy: 8 },
  { x: 50, y: 94, dx: 0, dy: 10 },
];

// A heart that sketches itself, pulses, sends out a few ink dots, fades and repeats.
// It is only on screen while something is really loading.
function Loader({ compact = false }) {
  const [slow, setSlow] = useState(false);

  // The free server can take a while to wake up, so after 6 seconds we say so
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={compact ? "loader compact" : "loader"} role="status" aria-label="Loading">
      <svg className="heart" viewBox="0 0 100 100" aria-hidden="true">
        <g className="heart-body">
          <path className="heart-line" pathLength="1" d={HEART_A} />
          <path className="heart-line thin" pathLength="1" d={HEART_B} />
        </g>
        {SPARKS.map((spark, index) => (
          <circle
            key={index}
            className="spark"
            cx={spark.x}
            cy={spark.y}
            r={index % 2 === 0 ? 1.8 : 1.3}
            style={{ "--dx": `${spark.dx}px`, "--dy": `${spark.dy}px`, "--k": index }}
          />
        ))}
      </svg>
      {slow && <p className="loader-note">Waking the server up</p>}
    </div>
  );
}

export default Loader;