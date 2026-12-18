# Stage 9 — Harvest execution and quality grading (`sugar_beet`)

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `beet_defoliator_lifter` required; generic harvester rejected | `equipment.json#beet_defoliator_lifter` (`crop_scope: ['sugar_beet']`); `scheduler/machine-capability.ts#harvestImplementCoversCrop` (#90), `#machineCapabilityVerdict` (#112), bound-implement root gate (#961-979); `tools/registry/machinery.ts#127` | source-verified |
| Grading from sugar 11–21% / tare 4–20%, 0.75–1.2 factor | `crop-quality.ts#SUGAR_BEET_QUALITY_BANDS` (#256-262), `#sugarBeetGradeForMeasuredQuality` (#279), `#sugarBeetValueFactorForMeasuredQuality` (#300), `#sugarBeetQuality` (#323) | source-verified |
| Grade/value persisted on the lot | `crop-quality.ts#harvestQualityOverlay` sugar-beet branch (#999-1025); `crop-completion-harvest.ts#1367-1469` computes `settledValueFactor`/`valueCentsPerUnit`, #1445-1464 grade, #1407-1469 harvested quantity | source-verified |
| 35 t/ac full yield persisted as integer tonnes | `sugar_beet.json#yield_ceiling` (35 t/ac); `crop-completion.ts#1051-1059` `yieldPotential`; `harvest.ts#harvestToInventory` rounds to safe-integer quantity (#843-849, #912-920) | committed-artifact + source-verified |
| Rejected work rolls back, no lot minted | `harvest.ts#harvestToInventory` throws on invalid id/quantity/value (#817-827) and refuses cover crops/null price (#809-816); `invokeToolInternal` witnesses unchanged state on refusal | source-verified |
| Nutrient export reconciles with soil pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest` (#328), called by `crop-completion.ts#1572` and `crop-completion-harvest.ts#830`; export capped at available pool | source-verified |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `harvest_field` (`tools/registry/field-work.ts#646`, with `headerId`/`zoneId`/`zones[]`), `manage_harvest`, `configure_machine`, `buy_machine`/`hire_contractor`; closed registry schemas via `registry.ts#844-905`. |
| Registration / availability | Single registry entry; `availableToolsForState` (#1054) gates by phase/capacity/cash; `machineCapabilityVerdict` gates activation and auto-dispatch. |
| Handler → mutation | `crop-completion-harvest.ts#applyHarvestCompletion` derives grade/value from stand + field state and calls `harvest.ts#harvestToInventory` (#1407); `harvest-summary.ts#upsertHarvestSummary` records one row per `fieldId:cropId:yearIndex`. |
| Scheduler / Night caller | Work-order completion fires through the field-operation and work-order hooks in one tick; idempotency keys prevent double settlement; Night `agronomy.ts` ages the resulting lot. |
| Persisted state / invariant | `InventoryLotState` with `unit: 't'`, integer `quantity`, `valueCents`, `grade`, `storageQuality` (sugar/tare/storability/curingDays), `harvestReport`; `HarvestSummaryRecord` invariants reject duplicate keys, bad day/revenue/net. |
| Observation / alert | `get_field_status` pre-lift grade/value forecast; `manage_harvest status` returns harvest summaries; harvest explain block reports settled moisture/test weight/loss. |
| Ledger / NAV | Harvest cost/revenue summary posted once; inventory book value is the cost basis; cash posts at sale, not at lift; NAV includes the lot at `scoring.ts` harvest/ inventory slices. |
| Evidence class | source-verified. |

## Assessment

A real lift requires the scoped lifter: the root-crop branch of `machineCapabilityVerdict`
needs the **bound** implement (or explicit header) to cover `sugar_beet`, so a catalog lifter
owned elsewhere cannot legitimize an incompatible combine. Root breakage/tare and soil tare
are graded in `sugarBeetQuality` and `harvestQualityOverlay#stoneStatePct`; expected yield is
an integer tonne lot. Rejected work does not mint a lot and harvest nutrient export is
capped by the soil pool. Grade and value factor are persisted in `storageQuality` and drive
the sale paths — see stage 10 for the cash-realization caveats (`SB26-02`, `SB26-03`).
