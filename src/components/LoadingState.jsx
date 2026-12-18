import { LoaderCircle, Sparkles } from "lucide-react";

export default function LoadingState() {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="loading-orbit"><Sparkles size={22} /><LoaderCircle size={55} className="spin loading-ring" /></div>
      <h2>Building your campaign</h2>
      <p>Finding the through-line, shaping the copy and bringing two visual directions to life.</p>
      <span className="loading-footnote">This can take a little while.</span>
    </div>
  );
}
