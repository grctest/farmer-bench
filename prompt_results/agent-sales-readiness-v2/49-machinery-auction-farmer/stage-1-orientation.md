# Stage 1 — Orientation

**Question.** Does `buildObservation` surface auction lots, reserve guidance and hammer estimates? **Verdict: PARTIAL.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `src/farmbench/engine/observe-views.ts:787-824` builds `slices.auctions.machines` with `listingId`, `reserveCents`, `bookCents`, `grossEstimateCents: hammer.grossCents`, `reserveMet` and `enablingTool: 'settle_machine_auction'`, using `auctionHammerWithReserve` at `:804-813`.
- `[SV]` The estimate seed is `energyWeatherSeedForState(state)` (`:796`), which reads `state.runConfig?.weatherSeed` else hashes climate/fields (`src/farmbench/engine/diversified-enterprises.ts:126-137`). Settlement uses `context?.seed ?? 'farmbench'` (`machinery-auction.ts:180-181`).
- `[SV]` Land lots are in the same slice (`:825-845`) with `enablingTool:'bid_on_land_auction'`.

**Finding (MEDIUM).** If `runConfig.weatherSeed` is absent or differs from the dispatcher context seed, the published `grossEstimateCents`/`reserveMet` will not match the settled hammer. **Fix:** pass the same authoritative seed to both (settle should use `energyWeatherSeedForState(state)` or observation should use `context.seed`).
