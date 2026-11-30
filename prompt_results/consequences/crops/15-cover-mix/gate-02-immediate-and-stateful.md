# Gate 2 — Immediate and stateful (cover mix)

The first material effect of each cover-mix omission lands in persisted intercrop, biomass, residue, `weedSeedbank`, soil-N or work-order state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late seeding, skipped/late termination, premature grazing and residue orders all bind through validated schemas. | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Registration/availability predicate | `providerVisibleTools` exposes the verbs; no predicate blocks the failing path. | `src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | `invokeTool` routes to the interseed/terminate/graze handler. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | First mutation: intercrop/biomass via `intercropFactor`; weed pressure via `advanceWeedSeedbank`; N credit via `coverCropNitrogenCredit`. | `src/farmbench/engine/intercropping.ts#intercropFactor`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` |
| Scheduler/Night caller | Nightly agronomy advances biomass/GDD and seedbank state on the first Night after the omission. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Intercrop record, `weedSeedbank`, soil N, residue and work-order status persist in `FarmState`. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | Biomass, termination-deadline and seed-set-risk alerts surface the new state with `enablingTool`. | `src/farmbench/engine/intercropping.ts#intercropAlerts`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Late termination, mowing, grazing and re-seed act on the same persisted records. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | No lot is minted: `base_price` null means no payable price exists to consume. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Input charges and the service credit post once through `postLedgerEntry`; NAV reads persisted field truth. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |

Verdict: Fully functional
Evidence class: source-verified
