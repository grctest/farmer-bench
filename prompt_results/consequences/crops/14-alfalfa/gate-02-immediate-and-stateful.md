# Gate 2 — Immediate and stateful (alfalfa)

The first material effect of each alfalfa omission lands in persisted stand-age, establishment, cut-quality, bale-moisture, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late seeding, skipped/late cut, wet-bale and termination orders all bind through validated schemas. | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Registration/availability predicate | `providerVisibleTools` exposes the verbs; no predicate blocks the failing path. | `src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | `invokeTool` routes to the seeding/cutting/baling/termination handler. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | First mutation: establishment via `alfalfaEstablishmentFactor`; cut quality via `alfalfaForageQuality`; age factor via `alfalfaStandAgeFactor`; bale moisture via field-harvest moisture path. | `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor`, `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality`, `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor`, `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Scheduler/Night caller | Nightly `advanceStoredCropQuality` regrades held hay lots on the first Night after baling. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Stand age, thinning, missed-cut history, lot grade/moisture and work-order status persist in `FarmState`. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` |
| Observation/alert | Stand-age, winterkill, cut-window, rain and bale-moisture alerts surface the new state with `enablingTool`. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Re-seed, re-cut, re-condition, divert and terminate-and-rotate act on the same persisted records. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | Persisted grade/moisture is what `settledLotPriceCents` prices; no caller label overrides it. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Input charges and lot value post once through `postLedgerEntry`; NAV reads the persisted stand/lots. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
