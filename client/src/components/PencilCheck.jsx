// A checkmark that looks drawn with a pencil, with an optional short note beside it.
// It only appears after something really succeeded.
function PencilCheck({ children }) {
  return (
    <span className="pencil-check" role="status">
      <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path className="pencil-line" pathLength="30" d="M5 17c3 2 5 5 7 9 4-9 9-16 16-21" />
        <path className="pencil-line second" pathLength="30" d="M6 16c3 2.4 5 5.3 6.6 8.8 4-8.6 9-15 15.2-19.6" />
      </svg>
      {children && <span>{children}</span>}
    </span>
  );
}

export default PencilCheck;