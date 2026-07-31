# Content Factory

**Product Marketing Intelligence Platform**

> Paste a product URL (or just type in the details), and get a complete, production-ready marketing package — audience analysis, storyboard, scripts, and video-generation prompts — in one shot.

Built primarily for **Philippine affiliate marketers** on **Shopee and TikTok Shop** — since both platforms actively block automated scraping, Content Factory works fully with manual product entry, and auto-fills what it can when a site allows it.

Content Factory is not a video generator. It's the creative director: it does the thinking so any AI video tool (Google Flow, Veo, Kling, Runway, and others) can do the rendering.

---

## What It Does

```
Enter product details (URL + title + price + description)
       │
       ▼
AI understands the product
       │
       ▼
Generates a complete marketing package
       │
       ▼
Export everything
```

One product becomes:

- **Product Analysis** — target audience, pain points, benefits, marketing angle
- **Storyboard** — 6–10 scenes (hook → problem → product → benefits → lifestyle → CTA)
- **Scripts** — voiceover, TikTok script, ad copy, captions
- **Prompts** — ready-to-paste prompts for Google Flow, Veo, Kling, and thumbnail generation
- **Export** — PDF, Markdown, and copy-to-clipboard, all in one package

No video is rendered by the platform itself. The user takes the output to whichever video AI tool they prefer.

---

## Why This Exists, and Why Manual-First

Writing a full marketing campaign for one product — a script, a storyboard, ad copy, and prompts for whichever AI video tool you're using — takes hours of manual work per product. Content Factory turns that into: enter the product, wait under a minute, download a package.

**Why manual entry, not just "paste a URL":** the dominant e-commerce platforms for our target users — Shopee and TikTok Shop — actively block automated scraping (login walls, bot detection). Rather than pretend automatic extraction works everywhere, Content Factory is built so the user can always just type in title/price/description themselves (which they already have in front of them on the product page). Automated extraction runs quietly in the background as a bonus — it works for Shopify-based stores and some others — but the product never depends on it working.

---

## Architecture

```
                                      USER
                                        │
                                        ▼
                           ┌────────────────────────┐
                           │       Frontend         │
                           │     Next.js + React    │
                           └───────────┬────────────┘
                                       │
                 Submits product form (URL + manual fields)
                                       │
                                       ▼
                           ┌────────────────────────┐
                           │    Backend API         │
                           │        FastAPI         │
                           └───────────┬────────────┘
                                       │
              ┌────────────────────────┼────────────────────────┐
              ▼                        ▼                        ▼
      Project + Product          PostgreSQL              BackgroundTasks
          Module                  (data)                (async, no Redis)
              │                                                  │
              ▼                                                  ▼
      Product Extraction                                AI Content Module
      (best-effort auto-fill:                          (single structured
       Shopify JSON API first,                          LLM call: analysis →
       Playwright fallback,                              storyboard → script →
       silently skips Shopee/                            prompts, in order)
       TikTok Shop)
                                                                  │
                                                                  ▼
                                                          Export Module
                                                                  │
                              ┌────────────────────────────────┼────────────────────────────────┐
                              ▼                                ▼                                ▼
                           PDF Export                  Markdown Export                  Copy / JSON
                                                                  │
                                                                  ▼
                                                                USER
```

**Core principle: Input → Understand → Create → Package**

| Stage          | Responsibility                                                                     |
| -------------- | ---------------------------------------------------------------------------------- |
| **Input**      | Collect product data — manually entered, with best-effort auto-fill where possible |
| **Understand** | Analyze the product, audience, pain points, marketing angle                        |
| **Create**     | Generate storyboards, scripts, captions, prompts                                   |
| **Package**    | Export everything into user-friendly formats                                       |

---

## Tech Stack

| Layer                 | Choice                                                                          |
| --------------------- | ------------------------------------------------------------------------------- |
| Frontend              | Next.js 15, TypeScript, Tailwind CSS, shadcn/ui                                 |
| Backend               | FastAPI (Python)                                                                |
| Database              | PostgreSQL via Supabase                                                         |
| Auth                  | Supabase Auth                                                                   |
| Background processing | FastAPI `BackgroundTasks` — no Redis/queue at MVP scale                         |
| Product extraction    | Shopify JSON API (primary) → Playwright (fallback) — best-effort auto-fill only |
| AI                    | Gemini 2.5 Flash / Flash-Lite (Google AI Studio free tier)                      |
| PDF export            | WeasyPrint                                                                      |
| Hosting               | Vercel (frontend) + Render (backend)                                            |

Built to run at **$0/month infrastructure cost** at MVP scale — see [`ai-creative-marketing-engine.md`](./ai-creative-marketing-engine.md) for the full cost breakdown and reasoning behind every choice.

---

## How Generation Works

1. User fills out the product form (URL, title, price, description — plus optional category/platform/features) → project created immediately
2. In the background (no Redis, just FastAPI `BackgroundTasks`): the system attempts to auto-fill any empty fields via the Shopify JSON API or Playwright — silently skipped for Shopee/TikTok Shop, since manual entry already has what's needed
3. One structured-output LLM call generates, **in order**:
   `analysis → storyboard → script → prompts`
   (each section builds on the one before it, in a single response — no separate round-trips)
4. Results saved to Postgres, packaged into PDF/Markdown/JSON
5. User downloads or copies the complete package

---

## Project Structure

```
project-root/
│
├── client/                    # Next.js frontend
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│
├── server/                    # FastAPI backend
│   ├── run.py                   # launcher (handles Windows event loop policy)
│   ├── main.py                  # app setup only
│   ├── core/                    # config, database
│   ├── models/                  # SQLAlchemy tables
│   ├── schemas/                 # Pydantic request/response shapes
│   ├── modules/
│   │   ├── projects/             # router / service / repository
│   │   ├── extraction/           # Shopify JSON + Playwright fallback
│   │   ├── ai_content/           # single merged LLM call
│   │   └── export/
│   └── utils/
│
└── storage/
```

---

## Roadmap

- [x] Phase 1 — manual/assisted product entry, creative package generation (analysis, storyboard, scripts, prompts, export)
- [ ] Credits / subscription system
- [ ] Redis + real worker queue (only if real concurrent load appears)
- [ ] Shopee / TikTok Shop official affiliate APIs — durable alternative to scraping
- [ ] Phase 2 — one-click video generation via provider APIs (Veo, Kling, Runway)

Video generation is deliberately out of scope for Phase 1 — see [`ai-creative-marketing-engine.md`](./ai-creative-marketing-engine.md) for the full Phase 2 design and per-provider cost breakdown (video generation currently runs $0.10–$6 per clip depending on provider/quality, with no free tier — this will sit behind a paid credit system when it ships).

---

## Status

🚧 Early development — Phase 1 in progress. Product extraction (Shopify JSON + Playwright fallback) working; manual-entry flow and AI generation module in progress.

---

## License

TBD
