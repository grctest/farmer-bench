# Stage 2 — Hammer inputs

**Question.** Do book, condition, hours, age and seeded noise all move the hammer? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `auctionRealisedGrossCents` (`src/farmbench/engine/machinery.ts:1560-1616`) computes `book × conditionFactor(`:1591`) × hoursFactor(1/(1+hours/AUCTION_HOURS_SCALE), `:1592`) × ageFactor(`:1593-1597`) × (1+noisePct)(`:1598-1606`)`.
- `[SV]` Age uses `machineAgeYearsAt` (`:1465-1479+`), preferring persisted acquisition date and falling back to `machineAgeYears` hours proxy (`:1450-1456`); `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` with floor `AUCTION_MIN_AGE_FACTOR = 0.4` (`:1441-1443`).
- `[SV]` Noise uses seeded `uniform(seed,'machinery.auction',day,phase,...,0)` (`:1598-1605`), bounded by `AUCTION_MARKET_NOISE_PCT = 0.1` (`:1432`).
- `[SV]` Live callers: `machinery-auction.ts:186,202`, `src/farmbench/tools/registry/quotes.ts:500`, `observe-views.ts:804`.

No advisory-only defect.
