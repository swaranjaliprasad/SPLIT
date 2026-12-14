// Smoothly opens and closes its content, like a folded piece of paper.
// The content stays mounted, so it can slide shut as well as open.
function Collapse({ open, children }) {
  return (
    <div className={open ? "collapse open" : "collapse"}>
      <div className="collapse-inner">{children}</div>
    </div>
  );
}

export default Collapse;