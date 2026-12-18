import { useState } from "react";
import { Check, ClipboardCheck, Copy, Download, Image as ImageIcon, LoaderCircle, RefreshCw } from "lucide-react";

const tabs = [
  { id: "concept", label: "Concept" },
  { id: "copy", label: "Copy" },
  { id: "checklist", label: "Checklist" },
  { id: "visuals", label: "Visuals" },
];

function CopyButton({ text, label = "Copy" }) {
  const [copied, setCopied] = useState(false);
  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button type="button" className="icon-action" onClick={copyText} aria-label={copied ? "Copied" : label} title={copied ? "Copied" : label}>
      {copied ? <Check size={15} /> : <Copy size={15} />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}

function ImagePromptList({ prompts }) {
  return (
    <section className="prompt-section">
      <div className="section-title-row">
        <h3>Image prompts</h3>
        <span className="quiet-count">{prompts.length} directions</span>
      </div>
      <div className="prompt-list">
        {prompts.map((item, index) => (
          <article className="prompt-item" key={`${item.title}-${index}`}>
            <ImageIcon size={17} aria-hidden="true" />
            <div><h4>{item.title}</h4><p>{item.prompt}</p></div>
            <CopyButton text={item.prompt} label="Copy prompt" />
          </article>
        ))}
      </div>
    </section>
  );
}

function CopyVariants({ variants, compact = false }) {
  return (
    <section className={`variants-section ${compact ? "is-compact" : ""}`}>
      <div className="section-title-row"><h3>Copy variants</h3><span className="quiet-count">3 options</span></div>
      <div className="variant-list">
        {variants.map((variant, index) => (
          <article className="variant-row" key={`${variant.label}-${index}`}>
            <div className="variant-index">0{index + 1}</div>
            <div className="variant-content">
              <div className="variant-meta"><span>{variant.label}</span><span>{variant.channel}</span></div>
              <h4>{variant.headline}</h4>
              <p>{variant.body}</p>
              <span className="variant-cta">{variant.cta} <span aria-hidden="true">↗</span></span>
            </div>
            <CopyButton text={`${variant.headline}\n\n${variant.body}\n\n${variant.cta}`} label="Copy variant" />
          </article>
        ))}
      </div>
    </section>
  );
}

function Checklist({ items, checkedItems, onToggle }) {
  return (
    <div className="checklist-content">
      <div className="tab-intro"><ClipboardCheck size={19} /><div><h2>Launch checklist</h2><p>A practical set of next steps to move the campaign toward launch.</p></div></div>
      <div className="checklist-list">
        {items.map((item, index) => {
          const checked = Boolean(checkedItems[index]);
          return (
            <label className={`checklist-row ${checked ? "is-done" : ""}`} key={`${item.task}-${index}`}>
              <input type="checkbox" checked={checked} onChange={() => onToggle(index)} />
              <span className="custom-check" aria-hidden="true">{checked && <Check size={14} />}</span>
              <span className="checklist-task">{item.task}<small>{item.owner} <i>·</i> {item.timing}</small></span>
              <span className="checklist-step">{String(index + 1).padStart(2, "0")}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function Visuals({ campaign, onRetry, retrying }) {
  return (
    <div className="visuals-content">
      <div className="visuals-heading"><div className="tab-intro"><ImageIcon size={19} /><div><h2>Campaign visuals</h2><p>Two rendered directions, with all three prompts ready to reuse.</p></div></div><button type="button" className="secondary-button retry-button" onClick={onRetry} disabled={retrying}><RefreshCw size={14} className={retrying ? "spin" : ""} />{retrying ? "Rendering" : "Retry visuals"}</button></div>
      {campaign.imageNotice && <p className="inline-notice" role="status">{campaign.imageNotice}</p>}
      {campaign.images.length ? (
        <div className="visual-grid">
          {campaign.images.map((image) => (
            <figure className="visual-card" key={image.id}>
              <div className="visual-frame"><img src={image.dataUrl} alt={image.title} loading="lazy" /></div>
              <figcaption><div><h3>{image.title}</h3><p>{image.revisedPrompt}</p></div><a className="icon-action download-action" href={image.dataUrl} download={`campaign-visual-${image.id}.jpg`} aria-label={`Download ${image.title}`}><Download size={15} /><span>Save</span></a></figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="visuals-error"><LoaderCircle size={18} /><span>Visuals are temporarily unavailable. Your prompts are ready below.</span></div>
      )}
      <ImagePromptList prompts={campaign.imagePrompts} />
    </div>
  );
}

function Concept({ campaign }) {
  const featuredImage = campaign.images[0];
  return (
    <div className="concept-content">
      <section className="concept-intro">
        <h2>{campaign.concept.headline}</h2>
        <p className="concept-summary">{campaign.concept.summary}</p>
        <div className="concept-notes">
          <div><span>Audience insight</span><p>{campaign.concept.audienceInsight}</p></div>
          <div><span>Key message</span><p>{campaign.concept.keyMessage}</p></div>
        </div>
      </section>

      {campaign.imageNotice && <p className="inline-notice" role="status">{campaign.imageNotice}</p>}
      {featuredImage ? (
        <figure className="hero-visual">
          <img src={featuredImage.dataUrl} alt={featuredImage.title} />
          <figcaption><span>{featuredImage.title}</span><a href={featuredImage.dataUrl} download="campaign-hero.jpg"><Download size={14} /> Save image</a></figcaption>
        </figure>
      ) : (
        <div className="visual-placeholder"><ImageIcon size={22} /><span>Your campaign visual will appear here.</span></div>
      )}
      {campaign.images.length > 1 && (
        <div className="secondary-visuals">
          {campaign.images.slice(1).map((image) => <figure key={image.id}><img src={image.dataUrl} alt={image.title} /><figcaption>{image.title}</figcaption></figure>)}
        </div>
      )}
      <ImagePromptList prompts={campaign.imagePrompts} />
      <CopyVariants variants={campaign.variants} compact />
    </div>
  );
}

export default function CampaignResults({ campaign, activeTab, setActiveTab, checkedItems, onToggleChecklist, onRetryVisuals, visualsLoading }) {
  return (
    <section className="results-panel" aria-label="Campaign results">
      <div className="result-tabs" role="tablist" aria-label="Campaign sections">
        {tabs.map((tab) => (
          <button
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            className={`result-tab ${activeTab === tab.id ? "is-active" : ""}`}
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
          >{tab.label}</button>
        ))}
      </div>
      <div className="result-tab-panel" id={`panel-${activeTab}`} role="tabpanel">
        {activeTab === "concept" && <Concept campaign={campaign} />}
        {activeTab === "copy" && <CopyVariants variants={campaign.variants} />}
        {activeTab === "checklist" && <Checklist items={campaign.checklist} checkedItems={checkedItems} onToggle={onToggleChecklist} />}
        {activeTab === "visuals" && <Visuals campaign={campaign} onRetry={onRetryVisuals} retrying={visualsLoading} />}
      </div>
    </section>
  );
}
