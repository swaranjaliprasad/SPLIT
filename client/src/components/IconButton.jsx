import { useEffect, useRef, useState } from "react";
import Icon from "./Icons.jsx";
import "./IconButton.css";

// A round sticker button with a drawn icon.
//   icon:    which drawing to show (see Icons.jsx)
//   label:   what screen readers and the hover tooltip say
//   caption: optional one-word caption under the sticker
//   variant: "primary" (burgundy), "ghost" (paper) or "danger" (red)
//   size:    "md" or "sm"
function IconButton({
  icon,
  label,
  caption,
  onClick,
  type = "button",
  disabled = false,
  variant = "primary",
  size = "md",
  expanded,
}) {
  const [playing, setPlaying] = useState(false);
  const timer = useRef(null);

  // stop the timer if the button disappears while its animation is running
  useEffect(() => () => clearTimeout(timer.current), []);

  function handleClick(event) {
    // the "playing" class makes the CSS animation run, then we remove it again
    clearTimeout(timer.current);
    setPlaying(true);
    timer.current = setTimeout(() => setPlaying(false), 700);
    if (onClick) onClick(event);
  }

  const classes = ["icon-btn", variant, size, playing ? "playing" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      aria-label={label}
      title={label}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={handleClick}
    >
      <span className="icon-face">
        <Icon name={icon} />
      </span>
      {caption && <span className="icon-caption">{caption}</span>}
    </button>
  );
}

export default IconButton;