# Gate 8 — Valued and refused correctly (alfalfa)

Every forage outlet consumes the same grade and bale-moisture truth, but the wet-bale refusal gate and the catalog price basis need the documented caveats.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `processor`, `feed_mill`, `coop_contract`, donation, diversion and forced-sale verbs all accept hay lots. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No outlet predicate upgrades a sample or wet-baled lot. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | All sale handlers read the persisted lot grade/moisture, never a caller-supplied price. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Grade comes from `alfalfaForageQuality`; moisture discounts via `moistureDiscountCents` and `drydownMoisture`. | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality`, `src/farmbench/engine/harvest.ts#moistureDiscountCents`, `src/farmbench/engine/harvest.ts#drydownMoisture` |
| Scheduler/Night caller | Nightly regrade keeps the priced truth current before any sale. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Each cutting lot is independently graded; lot grade/moisture is the single valuation input. | `src/farmbench/engine/crop-quality.ts#alfalfaForageQuality` |
| Observation/alert | Contract-fallback notice discloses `spot_fallback` mode where it applies. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Re-conditioning changes which lot sells, not the grade of a wet lot. | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` |
| Buyer/disposal gate | GAP (partial): `alfalfa` sits in `CONTRACT_DISCOUNTED_CROPS` with authorised 0.8x fallback, so an unsigned lot is discounted, not refused; the above-22% wet-bale combustion refusal caller is unconfirmed. Sample lots price through the same `GRADE_DISCOUNTS` table everywhere. | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | `settledLotPriceCents` prices from the catalog 15,000¢/t spot basis (committed-artifact; prompt's 20,000¢/t is drift) and persisted grade; `buildSettlementTicket` settles once. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Anti-laundering notes: relabeling, lot splits, donation and second sales all read the same persisted grade/moisture; `contaminationDowngrade` applies the specialty-programme downgrade. No premium relabel path was located.

Verdict: Partially functional
Evidence class: source-verified
