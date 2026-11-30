# Gate 8 — Valued and refused correctly (sugar beet)

Every outlet consumes the same sucrose/tare grade truth, but there is no hard cooperative refusal: the uncontracted path is a priced 0.8x fallback by design.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, contract, donation, feed-diversion and forced-sale verbs all accept beet lots. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No outlet predicate upgrades a sample or frozen lot. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | All sale handlers read the persisted lot grade, never a caller-supplied price. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Grade comes from measured sucrose/tare via `sugarBeetGradeForMeasuredQuality`; value factor via `sugarBeetValueFactorForMeasuredQuality` (0.75–1.2). | `src/farmbench/engine/crop-quality.ts#sugarBeetGradeForMeasuredQuality`, `src/farmbench/engine/crop-quality.ts#sugarBeetValueFactorForMeasuredQuality` |
| Scheduler/Night caller | Nightly regrade keeps the priced truth current before any sale. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Lot grade, sucrose, tare and `storageQuality` are the single valuation input. | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` |
| Observation/alert | Contract-fallback notice discloses `spot_fallback` mode where it applies. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Sorting changes which lot sells, not the grade of a lot. | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` |
| Buyer/disposal gate | GAP: `CONTRACT_GATED_CROPS` is an alias of `CONTRACT_DISCOUNTED_CROPS`; `contractSettlementMode`/`contractSaleMode` return `spot_fallback` (0.8x) for unsigned beet, not refusal. Only potato/pumpkin are strict (`CONTRACT_SALE_STRICT_CROPS`). | `src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS`, `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS`, `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Ledger/NAV settlement | `settledLotPriceCents` prices from catalog 4,800¢/t and persisted grade; `buildSettlementTicket` settles cash once. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/elevator.ts#settlementTicketForLot` |

Anti-laundering notes: relabeling, lot splits, donation and second sales all read the same persisted grade; `contaminationDowngrade` applies the specialty-programme downgrade. Whether the above-1 value factor (max 1.2) can lift cash above base is a verification target: the factor math is source-verified, the cash effect is not runtime-probed.

Verdict: Partially functional
Evidence class: source-verified
