/**
 * Gentle falling snow in three parallax layers.
 * Pure CSS (transform-only animations), so it runs on the GPU compositor: it stays smooth
 * while the page is loading and resumes instantly when you return to the tab. No JavaScript.
 * Reduced motion: the snow stays visible but does not move (see globals.css).
 */
export function SnowCanvas({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`snow ${className}`}>
      <div className="snow-sway snow-sway-b">
        <div className="snow-layer snow-far" />
      </div>
      <div className="snow-sway snow-sway-a">
        <div className="snow-layer snow-mid" />
      </div>
      <div className="snow-sway snow-sway-c">
        <div className="snow-layer snow-near" />
      </div>
    </div>
  );
}
