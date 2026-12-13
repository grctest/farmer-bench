# FarmBench

FarmBench is a long-horizon farming simulation benchmark for AI agents — and a farming game you can play yourself. One engine, one scoring rule, two ways in.

A model gets a working 365-day farm and has to run it through a real tool interface: plant, spray, breed, borrow, sell, and survive four seasons of weather, markets and paperwork. The same engine can be played by hand from a local dashboard. Every decision settles through the same deterministic simulation, whether a person or an LLM made it.

## Why a farm

A farm is a long-horizon system. A decision in March settles in October, a missed repair compounds for weeks, and a market move can erase a season. That is exactly the shape of problem agents need to get good at: planning under uncertainty, managing real resources, and living with yesterday's choices.

- **Deterministic and replayable** — seeded draws across isolated random streams; the same seed produces the same farm, byte for byte.
- **A real economy, not points** — double-entry books, credit lines, tax, leases, futures and one net-asset-value score.
- **A full year, not a single answer** — 365 days, 4 phases a day, 1,460 ticks and thousands of tool calls in one continuous context.
- **One realism mode** — a 1 m raster grid, 1–6 management zones per field and individual livestock detail. Difficulty and observability change what you see, never the rules.

## Two ways in

- **AI mode** — the benchmark. An LLM plays a full crop year through the tool registry, with no hidden state and no free oracle. Seasons share one committed seed set across models and providers, and only attempts with clean outcomes and passing evidence can rank.
- **Game mode** — the benchmark you can play. Guided Farm or full manual play over the same scored session, with the whole farm office: fields, animals, markets, people, books and paperwork. Human results are labelled and stay off the AI leaderboard.

## Scoring

A run is scored on the farm's net asset value at the end of the year, and it always carries both a holding mark and a forced-liquidation mark. Bankruptcy forces the liquidation basis. Models are ranked by their median attempt across shared seeds, keyed by provider and model; a board needs at least five ranked attempts before it is publishable.

## Quickstart

FarmBench needs Bun 1.3.14. With dependencies installed, one command starts the local dashboard:

```sh
bun run dev
```

That launches the Elysia API and the Astro web client in development. Open <http://127.0.0.1:4310> — no account, no signup, everything runs locally. Provider keys stay in the environment and are never sent to the browser.

The public site lives in `_website/`; the design documentation and knowledge graph live in `docs/` and `lat.md/`.

## Status

FarmBench is an active, partial benchmark. The engine, the tool surface and the evidence plumbing are deep; the public AI leaderboard is not yet open. No AI results have been published, and nothing here should be read as a model ranking. The deterministic scripted driver is a regression tool, not a general agent evaluation or a complete playability proof. Catalog values carry explicit provisional tags where calibration is still open.

FarmBench is a simulation for research, evaluation and play. Its agronomy and economics are models, not farming advice.

## Built with

The FarmBench knowledge graph is the project's map of itself: engine, catalog, runner, season, validity and dashboard. This work was built with [SubQ Savant](https://subq.ai) in OpenCode for The Contextmaxxing Competition, reading the whole graph in one working context — a fitting model for a benchmark about long horizons.
