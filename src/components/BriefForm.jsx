import { ArrowRight, LoaderCircle, Sparkles } from "lucide-react";

const channelOptions = ["Instagram", "TikTok", "Email", "Landing page", "Paid social", "In-store"];

function TextField({ id, label, value, onChange, placeholder, rows = 3, hint }) {
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      {rows > 1 ? (
        <textarea
          id={id}
          rows={rows}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required
        />
      ) : (
        <input id={id} value={value} onChange={onChange} placeholder={placeholder} required />
      )}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export default function BriefForm({ form, setForm, onSubmit, loading, submitError }) {
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const toggleChannel = (channel) => {
    setForm((current) => ({
      ...current,
      channels: current.channels.includes(channel)
        ? current.channels.filter((item) => item !== channel)
        : [...current.channels, channel],
    }));
  };

  return (
    <form className="brief-form" onSubmit={onSubmit} aria-busy={loading}>
      <div className="form-heading">
        <div>
          <h2>Start with the brief</h2>
          <p>Give the creative direction a little context.</p>
        </div>
        <span className="required-note">All fields required</span>
      </div>

      <TextField
        id="campaign-brief"
        label="Campaign brief"
        rows={3}
        value={form.brief}
        onChange={update("brief")}
        placeholder="What should this campaign help people feel, know, or do?"
      />
      <TextField
        id="target-audience"
        label="Target audience"
        rows={2}
        value={form.audience}
        onChange={update("audience")}
        placeholder="Who are you trying to reach?"
      />
      <TextField
        id="product-details"
        label="Product details"
        rows={2}
        value={form.productDetails}
        onChange={update("productDetails")}
        placeholder="Key features, benefits, and facts we can safely use."
      />

      <label className="field" htmlFor="campaign-tone">
        <span className="field-label">Tone</span>
        <select id="campaign-tone" value={form.tone} onChange={update("tone")} required>
          <option value="">Choose a tone</option>
          <option>Warm &amp; optimistic</option>
          <option>Bold &amp; punchy</option>
          <option>Calm &amp; premium</option>
          <option>Playful &amp; witty</option>
          <option>Confident &amp; expert</option>
          <option>Thoughtful &amp; human</option>
        </select>
      </label>

      <fieldset className="channel-fieldset">
        <legend className="field-label">Channels</legend>
        <div className="channel-list">
          {channelOptions.map((channel) => {
            const selected = form.channels.includes(channel);
            return (
              <button
                className={`channel-chip ${selected ? "is-selected" : ""}`}
                type="button"
                aria-pressed={selected}
                key={channel}
                onClick={() => toggleChannel(channel)}
              >
                {channel}
              </button>
            );
          })}
        </div>
      </fieldset>

      {submitError && <p className="form-error" role="alert">{submitError}</p>}

      <button className="primary-button generate-button" type="submit" disabled={loading}>
        {loading ? <LoaderCircle className="spin" size={17} /> : <Sparkles size={17} />}
        <span>{loading ? "Building your campaign" : "Generate campaign"}</span>
        {!loading && <ArrowRight size={17} />}
      </button>
      <p className="privacy-note">Briefs go to OpenAI through the app server. Your API key stays on the server.</p>
    </form>
  );
}
