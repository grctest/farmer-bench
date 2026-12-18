# Stage 4 — Live settlement path

Verdict: **fully functional** (source-verified; no runtime probe).

Persona: seed `1`, `realism_v1`, canonical opening, 365-day horizon.

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `advancePestPressure`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure`, `sclerotiniaHarvestSettlement` exported |
| Reachable | pass | all are called from production engine paths on a planted field |
| Executed | pass | agronomy tick → stand telemetry; harvest completion → lot grade/value |
| Effective | pass | `diseaseFactor` multiplies `settledValueFactor` and `diseaseGrade` constrains the lot grade |
| Observable / recoverable | pass | pressure/grade recorded on stand and lot + harvest report |
| Settled / durable | pass | settlement posts once at harvest completion; profile id persisted at Night |
| Repeatable / economical | pass (static) | same seed replays same pressure and settlement |

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| `advancePestPressure` called from agronomy | `agronomy.ts:940` inside `#pestPressureComponents` | source-verified |
| `diseaseInfectionPressure` via crop-zones | `crop-zones.ts:1934` inside `#cropWeatherStress` | source-verified |
| `sclerotiniaDiseasePressure` via harvest settlement | `crop-completion-harvest.ts:328` inside `#sclerotiniaHarvestSettlement` | source-verified |
| Settlement resolves `dry_bean_sclerotinia` for **both** hosts | `crop-completion-harvest.ts:305` (dry_bean/sunflower branch), `:332` `PEST_PROFILES['dry_bean_sclerotinia']`, call site `:1214–1224` | source-verified |
| Profile choice is state-derived, not caller-supplied | `profileForCropState` with `settledPestProfileId` from `field.cropQuality` (`:1203–1205`, `:1353–1355`) | source-verified |
| Protectant credit limited to completed fungicide inside flowering window | `sclerotiniaHarvestSettlement` lines 313–327 with `completedHarvestSprays` (lines 169–210) | source-verified |
| Loss changes persisted lot value | `settledValueFactor` line 1367–1379 includes `diseaseFactor`; `valueCentsPerUnit` line 1465–1469 | source-verified |
| Loss changes persisted lot grade | `diseaseGrade` → `combinedGrade` (line 1302–1306) → `worstGrade([...combinedGrade...])` (line 1448–1464) | source-verified |
| Harvest report discloses the pressure | `crop-completion-harvest.ts:1504–1506` publishes `diseasePressure`, `sprayedProtectant` for both hosts | source-verified |

## Complete trace

- **Public tool / action & schema:** `harvest_field` / `createHarvestWorkOrder`
  (`field_work`, orders 18–19) is the only public action that triggers harvest
  settlement. Its arguments are validated at the boundary by
  `src/farmbench/runner/tool-validation.ts#validateToolArgs` and normalized by
  `normalizeToolArgKeys`; completion work orders bind qualified resources through
  `maybeActivateCropWorkOrder` (`registry-work-orders.ts#maybeActivateCropWorkOrder`).
- **Registration & availability:** `field-work.ts#fieldWorkToolEntries` registers
  harvest; `TOOL_REGISTRY` asserts uniqueness; `availableToolsForState` exposes it
  in M/A/E phases.
- **Handler:** `crop-completion-harvest.ts#applyHarvestCompletion` lines 1090–1236
  computes `completedSprays`, the disease branch, and (for dry_bean/sunflower)
  delegates to `sclerotiniaHarvestSettlement`.
- **Engine mutation:** `harvestToInventory` creates the lot (single choke point,
  `harvest.ts#harvestToInventory`); grade/value are stamped on the lot; ledger posts
  harvest revenue and cost; `upsertHarvestSummary` records the crop-year row.
- **Scheduler / Night caller:** `tick.ts#runTick` runs `scheduler → agronomy → …
  → finance → scoring → observation`; harvest completion is gated by the scheduler
  (`scheduler/index.ts#createSchedulerSystem`), and the Night profile stamp is
  written in the agronomy pass (`agronomy.ts` lines 2066–2080).
- **Persisted state / invariants:** `field.cropStand.infectionPressure`,
  `field.cropQuality.settledPestProfileId`, inventory lot grade/value, harvest
  summary. `assertStateInvariants` validates ledger and stand/quality bounds.
- **Observation / alert:** `crop:head_rot` and `crop:spray_window` alerts
  (`observe-alerts.ts` lines 1411–1451); harvest report block.
- **Ledger / NAV:** lot sale posts through `market-sale-paths.ts#settledLotPriceCents`
  using the lot's persisted grade/value; NAV growing-crop value uses
  `crop-valuation.ts#growingCropValueCents`.
- **Exact source symbols most load-bearing:**
  `engine/pests.ts#sclerotiniaDiseasePressure`, `#pestSettlementEconomics`;
  `engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement`,
  `#applyHarvestCompletion`; `engine/agronomy.ts#pestPressureComponents`,
  `#fieldPestQuality`; `engine/crop-zones.ts#cropWeatherStress`.

## Findings referenced

- **DBS-03 (Medium)** — one slice of the settlement value factor
  (`sclerotiniaTimingGrade.valueFactor`) never reaches the lot; detailed in Stage 6.
- **Resolved since prior audit:** `pestSettledValueFactor` now applies the profile
  loss factor (verified at `pests.ts` lines 713–726), and the live path is not
  missing — it is present for both `dry_bean` and `sunflower`.
