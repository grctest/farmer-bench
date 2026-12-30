# 5. Economic threshold and treatment

## Scope

Verify the economic threshold is live and that a spray treatment respects label/PHI/REI/buffer/calibration gates and charges 1,800¢/acre from state with no caller-supplied efficacy or cost.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Threshold formula | `pests.ts#economicThresholdPressure` (line 1146) | source-verified | `cost / (cropValue * maxLoss * efficacy)`, clamped 0..1; returns 1 when preventable ≤ 0 |
| Threshold is live | `wildlife.ts#economicThresholdForSpecies` (line ~419), `pests.ts#pestTreatmentDecision` | source-verified | sets vertebrate pressure floor; scouting/alert decision |
| Waterhemp threshold (arithmetic) | corn/soybean catalog + profile | source-arithmetic | corn ≈ 6.98%; soybean ≈ 8.77% |
| 1,800¢/acre charge | `agronomy.ts#weedCompletionCharges` → `pests.ts#pestTreatmentChargeCents` | source-verified | `round(1800 * acres)` for a chemical weed pass; posted at Night (`settleAgronomyCharges`) |
| Charge dedupe | `agronomy.ts#weedChargeOrderTag` / `#ledgerRecordsWeedOrder` / `#withWeedOrderTags` | source-verified | order-tagged ledger postings prevent double charge |
| Mechanical ladder cost | `application-constraints.ts#WEED_TOOL_ECONOMICS` (line 1619), `#weedPassChargeCents` (1715), `#weedToolForOrder` (1013) | source-verified | weeder 800, hoe 1,400 (herbicide row 2,800 is not used; chemical pass uses the profile) |
| Label/PHI/REI/buffer gates | `field-work.ts#spray_field` → `createSprayWorkOrder` (line 2001) + `work-order-label-checks.ts` | source-verified | `checkStandardSprayBlocks` / `checkZoneSprayBlocks` → `LABEL_VIOLATION`; `applySprayLabelChecks` records non-legal cuts; `growthStage` must match stand |
| Calibration / setup | `createSprayWorkOrder` (`pressurePsi`, `boomHeightM`, `waterVolumeLPerAc` bounds; `SPRAYER_SETUP_OUT_OF_BOUNDS`) and `application-constraints.ts#sprayCoverageEfficacy` | source-verified | malformed setup refused; weak setup loses efficacy at completion |
| Cash gate | `createSprayWorkOrder` → `INSUFFICIENT_FUNDS` | source-verified | required = `pestTreatmentChargeCents(profile, acres)` vs cash + operating-line headroom |
| Caller-forged efficacy/cost | `createSprayWorkOrder` / `spray_field` argument reads | source-verified | no handler argument overrides profile cost/efficacy; closed schema rejects unknown keys |

## Trace

- **Exposed:** `spray_field` (order 15, phase M/A/E), `start_work_order` (order 10) for `operation: 'weed'`, `scout_field` (phase `*`).
- **Reachable:** field_work domain open; requires a crop stand, an inventory product (`spray_field`) or an owned implement (mechanical).
- **Executed:** booking gates run before `createSprayWorkOrder`; completion applies `applySprayWorkOrder` and `weedToolDecision`.
- **Effective:** `weedCompletionCharges` posts the 1,800¢/acre charge from the resolved waterhemp profile.
- **Recoverable:** `INSUFFICIENT_FUNDS` names `borrow_operating_line`; `LABEL_VIOLATION` names the blocks; `BELOW_ACTION_THRESHOLD` names `scout_field`.

## Status

- Evidence class: `source-verified` + `source-arithmetic`
- Outcome: **fully wired** (source)
