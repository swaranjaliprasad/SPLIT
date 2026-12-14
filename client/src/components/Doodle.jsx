// Tiny hand-drawn doodles, like pencil marks in the margin of a journal.
// They are used only in a few places, on purpose.
const DOODLES = {
  star: <path d="M16 4l3.2 8.6 9 .5-7 5.7 2.4 8.9-7.6-5-7.8 4.8 2.7-8.8-6.9-5.8 9-.3z" />,
  heart: (
    <path d="M16 27C6 19 4 14 4 10.5 4 7 6.8 5 9.7 5c2.5 0 4.7 1.4 6.3 4 1.6-2.6 3.8-4 6.3-4 2.9 0 5.7 2 5.7 5.5C28 14 26 19 16 27z" />
  ),
  flower: (
    <>
      <circle cx="16" cy="16" r="2.6" />
      <circle cx="16" cy="8.5" r="4" />
      <circle cx="23.1" cy="13.7" r="4" />
      <circle cx="20.4" cy="22" r="4" />
      <circle cx="11.6" cy="22" r="4" />
      <circle cx="8.9" cy="13.7" r="4" />
    </>
  ),
};

function Doodle({ name, className = "" }) {
  return (
    <svg className={`doodle ${className}`} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {DOODLES[name]}
    </svg>
  );
}

export default Doodle;