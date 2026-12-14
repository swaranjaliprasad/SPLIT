import { useEffect, useRef, useState } from "react";
import Icon from "./Icons.jsx";
import "./IconButton.css";

// One component, five kinds of button. Not every action should look equally important.
//   primary: a solid burgundy rectangle for the main action of a section (Start, Save, Add)
//   stamp:   an outlined green rectangle for confirming a payment (Paid)
//   quiet:   a small outlined square with only an icon, for secondary actions (undo, expand)
//   bare:    just an icon with no box at all (the trip arrow)
//   link:    an icon with a word beside it, like a text link (Add item, Edit)
//
// loading: true while a request is really running. The button is disabled, so it
//          cannot be pressed twice, and its icon keeps moving until the request ends.
function IconButton({
  icon,
  label, // what screen readers and the tooltip say
  caption, // optional visible word
  onClick,
  type = "button",
  disabled = false,
  loading = false,
  variant = "primary",
  size = "md", // "md" or "sm" (primary and quiet only)
  danger = false, // red tint
  expanded,
}) {
  const [playing, setPlaying] = useState(false);
  const timer = useRef(null);

  // stop the timer if the button disappears while its animation is running
  useEffect(() => () => clearTimeout(timer.current), []);

  function handleClick(event) {
    // the "playing" class makes the CSS animation run once, then we remove it again
    clearTimeout(timer.current);
    setPlaying(true);
    timer.current = setTimeout(() => setPlaying(false), 700);
    if (onClick) onClick(event);
  }

  const classes = [
    "icon-btn",
    variant,
    variant === "primary" || variant === "quiet" ? size : "",
    danger ? "danger" : "",
    loading ? "loading" : "",
    playing && !loading ? "playing" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const iconOnly = variant === "quiet" || variant === "bare";

  return (
    <button
      type={type}
      className={classes}
      aria-label={label}
      title={label}
      aria-expanded={expanded}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      onClick={handleClick}
    >
      <span className="icon-face">
        <Icon name={icon} />
        {!iconOnly && caption && <span className="inline-caption">{caption}</span>}
      </span>
    </button>
  );
}

export default IconButton;