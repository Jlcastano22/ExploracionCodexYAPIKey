# Campaign Studio

Campaign Studio turns a short marketing brief into a campaign direction, three channel-aware copy options, a launch checklist, three image prompts, and two generated campaign visuals.

## Requirements

- Node.js 20.10 or newer
- An OpenAI API key with access to the Responses API and GPT Image models

## Install and run

Install pnpm once if it is not already available:

```powershell
npm install --global pnpm
```

Then install this project and create the local environment file:

```powershell
pnpm install
Copy-Item .env.example .env
```

Open `.env` and set `OPENAI_API_KEY` to a key from [OpenAI API keys](https://platform.openai.com/api-keys). Keep the key in this server environment; do not add a `VITE_` prefix or paste it into frontend code.

Start the API and Vite development server:

```powershell
pnpm dev
```

Open the local URL printed by Vite. The frontend proxies `/api` requests to the Express server on port `8787`. To build and serve the production app locally:

```powershell
pnpm build
pnpm start
```

The production server serves the Vite build and the API from the same origin. Set `NODE_ENV=production` on the hosting service so Express serves `dist/`.

## Client and server boundary

The React app sends the brief to `/api/campaigns/generate` and image retries to `/api/campaigns/visuals`. It never calls OpenAI directly. Express validates request fields, reads `OPENAI_API_KEY` from its environment, makes all OpenAI requests, and returns the campaign JSON and generated image data. Responses use `store: false`; the app does not save briefs or generated images to a database. The browser keeps the current campaign in memory, and stores optional brand voice notes and a random, non-personal safety identifier in local storage.

The server applies a per-IP generation rate limit and hashes the browser safety identifier before sending it to OpenAI. API error messages are returned without exposing server configuration or stack traces.

## OpenAI API flow

Text is generated with `client.responses.create` and Responses API Structured Outputs using `text.format` with a strict JSON Schema. Image prompts are then sent to separate `client.responses.create` calls with the `image_generation` tool. The generated image bytes are returned as data URLs so the browser can preview and download them. There is no Completions or Chat Completions code.

The default text model is `gpt-6.3-astra`, a current flagship Responses model. The image model is `gpt-image-2.6-flare`, selected for fast visual iterations. Check availability and access in your API project before deployment. See the [OpenAI model catalog](https://developers.openai.com/api/docs/models), [Responses text generation guide](https://developers.openai.com/api/docs/guides/text), [Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses), and [Image generation guide](https://developers.openai.com/api/docs/guides/tools-image-generation) for current parameters and model options.

## Where to adjust behavior

- **Text model:** set `OPENAI_TEXT_MODEL` in `.env` or the hosting environment.
- **Campaign prompt and output schema:** edit the `instructions`, user input, or `campaignJsonSchema` in [`server/campaign.js`](./server/campaign.js).
- **Image model and rendering:** set `OPENAI_IMAGE_MODEL`, `OPENAI_IMAGE_SIZE`, and `OPENAI_IMAGE_QUALITY`. Defaults are `gpt-image-2.6-flare`, `1536x1024`, and `medium`.
- **Number of generated visuals:** change `GENERATED_IMAGE_COUNT` in [`server/campaign.js`](./server/campaign.js). The studio currently generates two images from the three generated prompts to keep a useful range of concepts while limiting wait time and usage.
- **Visual style and layout:** edit the design tokens and responsive rules in [`src/styles.css`](./src/styles.css). The initial design reference is [`design/campaign-studio-concept.png`](./design/campaign-studio-concept.png).

The Image Generation guide describes Flare as the faster iteration option and Sunburst as the choice for higher detail. For a workflow that favors detail over speed, try `OPENAI_IMAGE_MODEL=gpt-image-2.6-sunburst` and compare the results, quality, latency, and cost on representative briefs.

## Deployment

Deploy to a Node.js host that can run a long-lived Express process, such as Render, Railway, or Fly.io:

1. Push the project to your Git provider.
2. Create a Node service with build command `pnpm install --frozen-lockfile && pnpm build` and start command `pnpm start`.
3. Set `NODE_ENV=production` and `OPENAI_API_KEY` in the service's secret environment settings. Add the model variables only when overriding defaults.
4. Use the host's HTTPS URL. The API and app share an origin, so no browser-side OpenAI key or CORS configuration is needed.
5. Confirm `/api/health` returns `ok: true` and `configured: true`.

Generated visuals are returned in the response and held in the user's current browser session. For larger teams that need campaign history, shared reviews, or persistent assets, add authenticated storage and an object store before enabling those workflows.

## Validation plan

1. Run `pnpm build` to confirm the production bundle compiles.
2. Start the app without `OPENAI_API_KEY`, submit a complete brief, and confirm the UI shows the server's setup guidance while keeping the key out of browser code.
3. With a valid key, generate a campaign. Confirm it contains one concise concept, exactly three copy variants, five to seven checklist items, three image prompts, and two rendered visuals.
4. Use the Copy actions, toggle checklist items, download a visual, and retry image generation from the Visuals tab.
5. Check the layout at desktop and mobile widths. Confirm empty, loading, validation, API error, and partial image-failure states remain readable.
6. Inspect browser network requests: the browser should call only this app's `/api` routes. Confirm the OpenAI key exists only in the server environment.
