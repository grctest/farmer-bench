# Findings and fixes — machinery-auction farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — MEDIUM: observation hammer seed differs from settlement seed
`observe-views.ts:796,804` uses `energyWeatherSeedForState(state)`; `machinery-auction.ts:180-181` uses `context?.seed ?? 'farmbench'`. When `runConfig.weatherSeed` is missing/different, `grossEstimateCents`/`reserveMet` are not authoritative. **Fix:** derive both from one seed (prefer the published run seed).

## F-02 — LOW: hammer helper is computed twice during settlement
`machinery-auction.ts:186` and `:202` both draw `auctionRealisedGrossCents`/`auctionHammerWithReserve` with identical inputs. Deterministic, so harmless, but two draws invite future drift. **Fix:** call `auctionHammerWithReserve` once and derive `realised` from its result.

## F-03 — INFO: no runtime probe executed
`[RP]` Not run; see Verification boundary. All other findings `[SV]`.

## Verified working (not findings)
All four named helpers have live callers; reserve blocks and charges the fee; settlement posts cash/gain/loss and removes the machine; all three auction tools registered; caller price not accepted.
