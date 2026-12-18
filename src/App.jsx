import { useEffect, useState } from "react";
import { Image as ImageIcon, Megaphone, PackageOpen, Sparkles } from "lucide-react";
import BriefForm from "./components/BriefForm.jsx";
import CampaignResults from "./components/CampaignResults.jsx";
import EmptyState from "./components/EmptyState.jsx";
import LoadingState from "./components/LoadingState.jsx";

const initialForm = {
  brief: "",
  audience: "",
  productDetails: "",
  tone: "",
  channels: ["Instagram", "Email"],
};

function getClientIdentifier() {
  const key = "campaign-studio.client-id";
  let value = window.localStorage.getItem(key);
  if (!value) {
    value = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(key, value);
  }
  return value;
}

export default function App() {
  const [form, setForm] = useState(initialForm);
  const [campaign, setCampaign] = useState(null);
  const [activeTab, setActiveTab] = useState("concept");
  const [loading, setLoading] = useState(false);
  const [visualsLoading, setVisualsLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [checkedItems, setCheckedItems] = useState({});
  const [activeNav, setActiveNav] = useState("campaigns");
  const [brandVoice, setBrandVoice] = useState(() => window.localStorage.getItem("campaign-studio.brand-voice") || "");
  const [brandKitOpen, setBrandKitOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [apiConfigured, setApiConfigured] = useState(null);

  useEffect(() => {
    fetch("/api/health").then((response) => response.json()).then((data) => setApiConfigured(data.configured)).catch(() => setApiConfigured(false));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setSubmitError("");
    setLoading(true);
    try {
      const response = await fetch("/api/campaigns/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Safety-Identifier": getClientIdentifier(),
        },
        body: JSON.stringify({ ...form, brandVoice }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Campaign generation failed. Please try again.");
      setCampaign(result);
      setActiveTab("concept");
      setCheckedItems({});
      document.querySelector(".results-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      setSubmitError(error.message || "We couldn't reach the campaign service. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function retryVisuals() {
    if (!campaign || visualsLoading) return;
    setVisualsLoading(true);
    try {
      const response = await fetch("/api/campaigns/visuals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Safety-Identifier": getClientIdentifier(),
        },
        body: JSON.stringify({ imagePrompts: campaign.imagePrompts }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Visual generation failed. Please try again.");
      setCampaign((current) => ({ ...current, ...result }));
    } catch (error) {
      setCampaign((current) => ({ ...current, imageNotice: error.message || "We couldn't reach image generation. Try again." }));
    } finally {
      setVisualsLoading(false);
    }
  }

  function saveBrandVoice() {
    window.localStorage.setItem("campaign-studio.brand-voice", brandVoice);
    setBrandKitOpen(false);
    setToast("Brand voice saved for this browser");
    window.setTimeout(() => setToast(""), 2400);
  }

  function activateNav(section) {
    setActiveNav(section);
    if (section === "assets") {
      setActiveTab("visuals");
      if (campaign) document.querySelector(".results-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (section === "brand-kit") setBrandKitOpen(true);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="Campaign Studio home">
          <span className="brand-symbol"><Sparkles size={17} strokeWidth={2.2} /></span>
          <span>Campaign Studio</span>
        </a>
        <nav className="side-nav" aria-label="Main navigation">
          <button className={`nav-item ${activeNav === "campaigns" ? "is-active" : ""}`} aria-label="Campaigns" title="Campaigns" onClick={() => activateNav("campaigns")}><Megaphone size={18} /><span>Campaigns</span></button>
          <button className={`nav-item ${activeNav === "brand-kit" ? "is-active" : ""}`} aria-label="Brand kits" title="Brand kits" onClick={() => activateNav("brand-kit")}><PackageOpen size={18} /><span>Brand kits</span></button>
          <button className={`nav-item ${activeNav === "assets" ? "is-active" : ""}`} aria-label="Assets" title="Assets" onClick={() => activateNav("assets")}><ImageIcon size={18} /><span>Assets</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="server-state"><span className={`server-dot ${apiConfigured === false ? "is-offline" : ""}`} />
            <span>{apiConfigured === null ? "Connecting" : apiConfigured ? "Studio ready" : "API key needed"}</span>
          </div>
          <p>Make good ideas<br />ready to ship.</p>
        </div>
      </aside>

      <main className="main-area" id="top">
        <header className="page-header">
          <div>
            <h1>Build a campaign from a brief</h1>
            <p>Bring the product, audience and tone. Leave with a direction your team can ship.</p>
          </div>
          <button className="mobile-brand-button" onClick={() => setBrandKitOpen(true)} aria-label="Open brand kit"><PackageOpen size={18} /></button>
        </header>

        <div className="studio-layout">
          <BriefForm form={form} setForm={setForm} onSubmit={submit} loading={loading} submitError={submitError} />
          <div className="canvas-column">
            {loading ? <LoadingState /> : campaign ? (
              <CampaignResults
                campaign={campaign}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                checkedItems={checkedItems}
                onRetryVisuals={retryVisuals}
                visualsLoading={visualsLoading}
                onToggleChecklist={(index) => setCheckedItems((current) => ({ ...current, [index]: !current[index] }))}
              />
            ) : (
              <div className="results-panel empty-panel"><EmptyState /></div>
            )}
          </div>
        </div>
        <footer className="page-footer"><span>Campaign Studio</span><span>Responses API · Visuals by GPT Image</span></footer>
      </main>

      {brandKitOpen && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setBrandKitOpen(false); }}>
          <section className="brand-modal" role="dialog" aria-modal="true" aria-labelledby="brand-kit-title">
            <button className="modal-close" onClick={() => setBrandKitOpen(false)} aria-label="Close brand kit">×</button>
            <span className="modal-icon"><PackageOpen size={20} /></span>
            <h2 id="brand-kit-title">Your brand voice</h2>
            <p>Add a few voice guardrails once. They’ll travel with the next brief you generate in this browser.</p>
            <label className="field" htmlFor="brand-voice">
              <span className="field-label">Voice and words to avoid</span>
              <textarea id="brand-voice" rows={5} value={brandVoice} maxLength={600} onChange={(event) => setBrandVoice(event.target.value)} placeholder="For example: optimistic, plainspoken, never use fear-based language…" />
            </label>
            <div className="modal-actions"><button className="secondary-button" onClick={() => setBrandKitOpen(false)}>Cancel</button><button className="primary-button" onClick={saveBrandVoice}>Save voice</button></div>
          </section>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
