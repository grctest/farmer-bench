# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed year show auction value landing in cash/parcel state? **Verdict: SOURCE-VERIFIED; NO PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Chain: reserve (`lease-engine.ts:691-713` via `land-auctions.ts:298-307`) -> neighbour bids (`:361-373`) -> clearing (`lease-engine.ts:809-870`) -> state/cash (`land-auctions.ts:421-463` or `:511-556`) -> NAV through `collectRawSums` land/parcels (`src/farmbench/engine/scoring.ts:535-565`).
- `[SV]` `src/farmbench/tools/input-schema-fallbacks.json` exposes the bid tool to providers; `docs/reference/scripted-year-baseline.json` carries reference auction outcomes, not a probe here.

`[RP]` Not run: no `--seed 1` land-auction season. **Fix:** script a rent win and a sale win under `--seed 1`, asserting lease/field or parcel/cash deltas, plus a below-reserve bid asserting no cash/parcel change.
