import { ArrowDown, Images, Sparkles } from "lucide-react";

export default function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-mark" aria-hidden="true">
        <span className="empty-sheet empty-sheet-back" />
        <span className="empty-sheet empty-sheet-front"><Sparkles size={21} strokeWidth={1.65} /></span>
      </div>
      <h2>Your next campaign starts here</h2>
      <p>Fill in the brief and choose where it will show up. Your concept, copy, checklist and visual directions will appear here.</p>
      <div className="empty-flow">
        <span><span className="flow-number">01</span> Add your brief</span>
        <ArrowDown size={14} aria-hidden="true" />
        <span><span className="flow-number">02</span> Generate a direction</span>
        <ArrowDown size={14} aria-hidden="true" />
        <span><Images size={14} aria-hidden="true" /> Review the creative</span>
      </div>
    </div>
  );
}
