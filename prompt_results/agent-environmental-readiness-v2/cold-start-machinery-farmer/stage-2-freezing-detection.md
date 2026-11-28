# Stage 2 — Freezing detection

Question: is the cold season actually detected and signalled in time?

## Design intent

`lat.md/season-workflows.md` defines freezing-season work windows and their deadlines.

## What works (source-verified)

- `machinery.ts#isFreezingSeason` (`:1248-1253`) is temperature-driven with a calendar fallback; used by `createMachinerySystem` (`:317`) and the lay-up/exposure Night passes (`:1412`, `:1585`, `:1706`).

## What is broken / missing for an AI agent

- No forward-looking signal: detection is same-day, and `daysUntilFreezingSeason` is not exposed (F-05). An agent cannot refuel or lay up *before* the freeze from status alone.

## How to fix

Publish a `daysUntilFreezingSeason` forecast derived from the weather stream and the calendar fallback.
