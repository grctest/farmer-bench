# Stage 5 — Economic threshold and treatment

## Scope

Verify the economic threshold is live, treatment respects label/PHI/REI/buffer and calibration gates, and 3,000¢/acre is charged from state with no caller-controlled cost/efficacy.

## Trace

| Item | Source | Verdict |
|---|---|---|
| `economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))` | `src/farmbench/engine/pests.ts:1146-1183` | implemented exactly; returns 1 when preventable value is 0 |
| Live use in treatment decision | `pestTreatmentDecision` (`pests.ts:1097-1144`): `treat = pressure >= threshold && preventableLoss > cost` | live |
| Live use for vertebrate floor | `economicThresholdForSpecies` (`wildlife.ts:419-431`) | live |
| Threshold published to agent | `scout_field` → `epidemiology.treatment.economicThreshold`; `pestPressure.economicThreshold` in the field projection; alert message | yes |
| Treatment tool | `spray_field` (order 15, phase `M/A/E`, domain `field_work`, schema `schemaWithExtraArgs('spray_field','field_work',ZONE_SCOPE_PROPERTIES)`) | exposed once, no placeholder |
| Booking gates | `workWindowBlock('spray')`, `sprayDriftDecision`, `sprayThresholdBlock` (fresh scout + threshold + resistance), `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, then `createSprayWorkOrder` | live |
| Label/PHI/REI/buffer | `checkStandardSprayBlocks` / `checkZoneSprayBlocks` (`work-order-label-checks.ts:380-540`) derive harvest day, REI, plant-back, buffer and certification from state; legal-mirror cuts are hard `LABEL_VIOLATION`, rate/wind/stage cuts become priced violations in standard mode | live |
| Charge from state | `weedCompletionCharges` (`agronomy.ts:804-855`) resolves the guild profile via `treatmentProfileForGuild`; for corn + fungicide → `gray_leaf_spot` → 3,000¢/acre; posted once by `settleAgronomyCharges` with a ledger order tag (idempotent) | live |
| Funds gate at booking | `INSUFFICIENT_FUNDS` when `3000 × acres > cash + available credit`, enabling tool `borrow_operating_line` | live |
| Caller cost/efficacy | none in the schema/handler; the profile is the only authority | no forgeable path |

## Findings

- **GLS-03** (High): the fresh-scout gate requires a scouting record whose recorded profile guild matches the spray guild. `scout_field` picks its profile from `pestPressureComponents` without weather/degree-day/infection inputs; on corn at emergence/vegetative/flowering that is `waterhemp` (weed), so a fungicide booking is refused as `SCOUT_REQUIRED` even after the agent scouted. The normal free loop is blocked until grain_fill or a paid `scout_field_visit`.
- **GLS-12** (Low): the threshold uses the profile's 0.65 efficacy, while the live fungicide gives a fixed ×0.3 pressure cut (70% efficacy) for 21 days, so the published break-even (≈0.253 for corn) is ~7% above the live break-even (≈0.235).

## Source-derived arithmetic (corn, catalog values)

- crop value = 220 bu/ac × 460¢/bu = **101,200¢/acre**
- preventable value at full pressure = 101,200 × 0.18 × 0.65 = **11,840.4¢/acre**
- economic threshold = 3,000 / 11,840.4 = **0.253**
- net benefit at pressure 1 = 11,840.4 − 3,000 = **8,840.4¢/acre**
- corn_early: 195 bu/ac → 89,700¢/acre → threshold **0.286**

## Evidence matrix

| Gate | Verdict |
|---|---|
| Threshold formula live | pass |
| Threshold drives alert and scout gate | pass |
| `spray_field` reachable (phase/registry) | pass |
| Label/PHI/REI/buffer gates | pass (standard policy prices non-legal cuts) |
| Calibration / sprayer setup gates | pass (`SPRAYER_SETUP_OUT_OF_BOUNDS`, `MACHINE_NOT_DELIVERED`) |
| 3,000¢/acre charged from state, once | pass |
| Caller cannot supply cost/efficacy | pass |
| Free scout unlocks fungicide in vegetative/flowering | **fail** (GLS-03) |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — threshold, gates and charging are live and state-derived; the free scouting path does not reliably unlock the treatment for gray leaf spot.
