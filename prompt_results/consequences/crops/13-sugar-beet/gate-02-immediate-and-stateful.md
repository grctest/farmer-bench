# Gate 2 — Immediate and stateful (sugar beet)

The first material effect of each beet omission lands in persisted stand, sucrose/tare, clamp, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Late plant, skipped defoliation, generic-lifter harvest, skipped harvest and clamp-hold orders all bind through validated schemas. | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Registration/availability predicate | `providerVisibleTools` exposes the verbs; no predicate blocks the failing path. | `src/farmbench/tools/registry.ts#providerVisibleTools` |
| Handler | `invokeTool` routes to the planting/harvest/sale handler. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | First mutation: `cropStand` GDD/stage from `advanceStandDayWithClimate`; sucrose/tare from `sugarBeetQuality`; tare shrink via `harvestQualityOverlay`. | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate`, `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`, `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` |
| Scheduler/Night caller | Nightly `advanceStoredCropQuality` regrades held lots in place on the first Night after harvest. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Stand, `storageQuality`, lot quantity/grade and work-order status persist in `FarmState`. | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Observation/alert | `rootHoldingAlerts` and frost/harvest-window alerts surface the new state with `enablingTool`. | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts`, `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant, careful re-lift and clamp protection act on the same persisted records. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Persisted grade/valueFactor is what `settledLotPriceCents` prices; no caller label overrides it. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Input charges and lot value post once through `postLedgerEntry`; NAV reads the persisted stand/lot. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional
Evidence class: source-verified
