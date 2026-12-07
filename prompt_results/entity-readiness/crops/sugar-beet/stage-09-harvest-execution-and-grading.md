# Stage 09 - Harvest execution and quality grading (sugar beet)

**Stage question:** Does a sugar-beet harvest require `beet_defoliator_lifter`, grade root breakage and soil tare, persist 35 t/ac expected yield as integer tonnes and the sugar/tare grade on the lot, and roll back rejected work rather than minting a lot?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field`. |
| Reachable | Pass | source-verified | Lifter bound. |
| Executed | Pass | source-verified | Completion settles. |
| Effective | Pass | source-verified | Grade/value/quantity from persisted truth. |
| Observable & recoverable | Pass | source-verified | Rejection codes. |
| Settled & durable | Pass | source-verified | Grade persists on lot. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

- Lifter scope: `equipment.json:895-916`; `headerCoversCrop` at harvest tool.
- Sugar/tare grade: `crop-quality.ts#sugarBeetQuality` (320-352) -> `harvestQualityOverlay` (951-977).
- Value factor: `sugarBeetValueFactorForMeasuredQuality` (297-308), applied to `valueCentsPerUnit` via `settledValueFactor` (`crop-completion-harvest.ts:1254,1358`).
- Tonnes persisted: `crop-completion-harvest.ts:1331` `unit: stand.yieldUnit` ('t'); `harvest.ts#harvestToInventory` requires safe integer quantity.
- Test weight suppressed for root lots: `crop-completion-harvest.ts:1270-1285`.
- Nutrient export reconciles: `crop-nutrients.ts#settleCropNutrientsAtHarvest` capped by pool.
- Rejected work rolls back: validation before lot mint; effect keyed by order id.

## End-to-end trace

1. **Tool** - `harvest_field`.
2. **Schema** - field/machine/settings.
3. **Handler** - `createHarvestWorkOrder`.
4. **Engine mutation** - `harvestQualityOverlay` -> `harvestToInventory`.
5. **Scheduler/Night** - settlement + nutrient export.
6. **Observation** - lot grade in inventory.
7. **Ledger/NAV** - cost; inventory value.
8. **Invariants** - integer tonnes, safe cents.

## Source-verified specifics

- Grade ladder: US No.1 needs sugar >=16% and tare <=10%; US No.2 >=14%/14%; else sample (`SUGAR_BEET_QUALITY_BANDS`, `crop-quality.ts:253-259,276-294`).
- Tare shrink and value factor both derive from the same measured sugar/tare, so a caller cannot label a lot US No.1.

## Gaps

- No probe of a rejected harvest leaving inventory unchanged.
- "Root breakage" is represented as a harvest-report `lifterBreakagePct` and tare, not a separate physical damage pool; recorded as a modelling approximation.
