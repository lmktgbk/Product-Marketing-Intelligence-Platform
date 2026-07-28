# ContentFactory

**Product Marketing Intelligence Platform**

> Paste a product URL. Get a complete, production-ready marketing package — audience analysis, storyboard, scripts, and video-generation prompts — in one shot.

ContentFactory is not a video generator. It's the creative director: it does the thinking so any AI video tool (Google Flow, Veo, Kling, Runway, and others) can do the rendering.

---

## What It Does

```
Paste Product URL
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

One product URL becomes:

- **Product Analysis** — target audience, pain points, benefits, marketing ContentFactory
- **Storyboard** — 6–10 scenes (hook → problem → product → benefits → lifestyle → CTA)
- **Scripts** — voiceover, TikTok script, ad copy, captions
- **Prompts** — ready-to-paste prompts for Google Flow, Veo, Kling, and thumbnail generation
- **Export** — PDF, Markdown, and copy-to-clipboard, all in one package

No video is rendered by the platform itself. The user takes the output to whichever video AI tool they prefer.

---

## Why This Exists

Writing a full marketing campaign for one product — a script, a storyboard, ad copy for five platforms, and prompts for whichever AI video tool you're using — takes hours of manual work per product. ContentFactory turns that into: paste a link, wait under a minute, download a package.

The product's value isn't rendering video (expensive, slow, and locked to whichever provider's API you pick). The value is the **creative brief** — the strategic thinking that has to happen before any video gets made.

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
                          Paste Product URL
                                       │
                                       ▼
                           ┌────────────────────────┐
                           │    Backend API         │
                           │        FastAPI         │
                           └───────────┬────────────┘
                                       │
              ┌────────────────────────┼────────────────────────┐
              ▼                        ▼                        ▼
      Project + Product          PostgreSQL               Redis Queue
          Module                  (data)                (job + status)
              │                                                  │
              ▼                                                  ▼
      Product Extraction                                  Worker Process
      (Playwright)                                               │
                                                                  ▼
                                                    AI Content Module
                                                    (single structured
                                                     LLM call: analysis →
                                                     storyboard → script →
                                                     prompts, in order)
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

**Core principle: Extract → Understand → Create → Package**

| Stage          | Responsibility                                                       |
| -------------- | -------------------------------------------------------------------- |
| **Extract**    | Read the product page, turn it into structured data                  |
| **Understand** | Analyze the product, audience, pain points, marketing ContentFactory |
| **Create**     | Generate storyboards, scripts, captions, prompts                     |
| **Package**    | Export everything into user-friendly formats                         |

Each module has a single responsibility, so any one piece (scraper, LLM provider, export format) can be swapped without touching the rest.

---

## Tech Stack

| Layer              | Choice                                                        |
| ------------------ | ------------------------------------------------------------- |
| Frontend           | Next.js 15, TypeScript, Tailwind CSS, shadcn/ui               |
| Backend            | FastAPI (Python)                                              |
| Database           | PostgreSQL via Supabase                                       |
| Auth               | Supabase Auth                                                 |
| Queue              | Redis (via Upstash) — no BullMQ, plain job list + status keys |
| Product extraction | Playwright (Python)                                           |
| AI                 | Gemini 2.5 Flash / Flash-Lite (Google AI Studio free tier)    |
| PDF export         | WeasyPrint                                                    |
| Hosting            | Vercel (frontend) + Render (backend + worker)                 |

Built to run at **$0/month infrastructure cost** at MVP scale — see [`ai-creative-marketing-engine.md`](./ai-creative-marketing-engine.md) for the full cost breakdown and reasoning behind every choice.

---

## How Generation Works

1. User pastes a product URL → project created, job queued in Redis
2. Worker extracts structured product data via Playwright
3. Worker sends one structured-output LLM call that generates, **in order**:
   `analysis → storyboard → script → prompts`
   (each section builds on the one before it, in a single response — no separate round-trips)
4. Results saved to Postgres, packaged into PDF/Markdown/JSON
5. User downloads or copies the complete package

---

## Project Structure

```
project-root/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── pages/
│   └── lib/
│
├── backend/
│   ├── api/
│   ├── modules/
│   │
│   ├── product/
│   │   ├── extractor.py
│   │   └── parser.py
│   │
│   ├── ai/
│   │   └── generate.py        # single merged LLM call
│   │
│   ├── exports/
│   │   ├── pdf.py
│   │   ├── markdown.py
│   │   └── zip.py
│   │
│   ├── queue/
│   │   └── worker.py
│   │
│   ├── database/
│   │
│   └── models/
│
└── storage/
```

---

## Roadmap

- [x] Phase 1 — creative package generation (analysis, storyboard, scripts, prompts, export)
- [ ] Credits / subscription system
- [ ] Phase 2 — one-click video generation via provider APIs (Veo, Kling, Runway) for platforms with stable APIs
- [ ] Direct platform imports (Amazon, Shopify, TikTok Shop, Etsy) instead of pasting a URL

Video generation is deliberately out of scope for Phase 1 — see [`ai-creative-marketing-engine.md`](./ai-creative-marketing-engine.md) for the full Phase 2 design and per-provider cost breakdown (video generation currently runs $0.50–$6 per clip depending on provider/quality, with no free tier — this will sit behind a paid credit system when it ships).

---

## Status

🚧 Early development — Phase 1 in progress.

---

## License

TBD
