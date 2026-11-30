# Stage 2 — Risk score

Question: does hot humid grain raise a real, actionable score?

## Design intent

`lat.md/environmental-systems.md` describes worker bin-entry hazards and the dust-fire score.

## What works (source-verified)

- `binDustFireRisk` (`bin-entry.ts:143`) is computed from grain temperature/humidity and lot condition, and is consumed by the hard entry gate (`resolveBinEntrySafety`, `:56`) and by observation (`observe-views.ts:1338`). It is a real, actionable number, not a cosmetic label.

## What is broken / missing for an AI agent

- The score is only acted on when a `bin_entry` is requested; there is no Night hazard draw, so the score never settles on its own (finding 1). `crustedGrain` is caller-supplied (`:91`), so the score can be evaded by a self-declaration.

## How to fix

Add a Night event path for high-risk lots (finding 1) and derive `crustedGrain` from persisted storage state (finding 4).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: binDustFireRisk (:143) is seeded-real and observable; no change this pass.
