// Hand-drawn style icons. Each is a small SVG on a 48 x 48 grid.
// The ic-... class names are what IconButton.css animates when the button is pressed.
const ICONS = {
  newPage: (
    <>
      <path d="M12 6h18l8 8v28H12z" />
      <path d="M30 6v8h8" />
      <g className="ic-plus">
        <path d="M25 24v12M19 30h12" />
      </g>
    </>
  ),
  addFriend: (
    <>
      <g className="ic-body">
        <circle cx="20" cy="16" r="7" />
        <path d="M7 41c0-8 6-13 13-13s13 5 13 13" />
      </g>
      <g className="ic-plus">
        <path d="M39 10v12M33 16h12" />
      </g>
    </>
  ),
  stamp: (
    <>
      <g className="ic-head">
        <circle cx="24" cy="8" r="4.5" />
        <path d="M24 13v13" />
        <path d="M12 26h24v7H12z" />
      </g>
      <path d="M8 41h32" />
      <ellipse className="ic-ink" cx="24" cy="41" rx="17" ry="4" />
    </>
  ),
  plus: (
    <g className="ic-plus">
      <path d="M24 10v28M10 24h28" />
    </g>
  ),
  close: (
    <g className="ic-plus">
      <path d="M13 13l22 22M35 13L13 35" />
    </g>
  ),
  seal: (
    <>
      <circle className="ic-seal" cx="24" cy="24" r="17" />
      <path className="ic-check" pathLength="30" d="M15 25l7 7 12-14" />
    </>
  ),
  phone: (
    <g className="ic-phone">
      <rect x="14" y="5" width="20" height="38" rx="4" />
      <rect x="19" y="13" width="10" height="10" />
      <path d="M21 36h6" />
    </g>
  ),
  undo: (
    <g className="ic-arrow">
      <path d="M18 12l-8 7 8 7" />
      <path d="M10 19h19a9 9 0 0 1 0 18H18" />
    </g>
  ),
  chevron: <path className="ic-chev" d="M12 18l12 12 12-12" />,
  trash: (
    <>
      <g className="ic-lid">
        <path d="M10 14h28M19 14V9h10v5" />
      </g>
      <path d="M14 14l2 27h16l2-27M21 21v13M27 21v13" />
    </>
  ),
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {ICONS[name]}
    </svg>
  );
}

export default Icon;