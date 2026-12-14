import { useEffect, useState } from "react";
import "./Loader.css";

// A coin that splits in two and comes back together.
// If it is still showing after 6 seconds, the free server is probably waking up.
function Loader() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="loader" role="status" aria-label="Loading">
      <svg className="coin" viewBox="0 0 120 120" aria-hidden="true">
        <ellipse className="coin-shadow" cx="60" cy="110" rx="30" ry="5" />
        <g className="half left">
          <path className="coin-body" d="M60 20A40 40 0 0 0 60 100Z" />
          <path className="coin-ring" d="M60 31A29 29 0 0 0 60 89" />
        </g>
        <g className="half right">
          <path className="coin-body" d="M60 20A40 40 0 0 1 60 100Z" />
          <path className="coin-ring" d="M60 31A29 29 0 0 1 60 89" />
        </g>
      </svg>
      {slow && <p className="loader-note">Waking the server up</p>}
    </div>
  );
}

export default Loader;