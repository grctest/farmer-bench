# Stage 5 - Health and breeding

Question: do treatment, vet, disease reporting, vaccination/deworming and diagnostics behave
with withdrawal, quarantine, standstill, movement certificates and recovery at every sale
outlet - and do layers/broilers reproduce through the hatchery rather than gestation?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Treat/standstill/report | `manage_livestock` | actions `treat`, `standstill_status`, `report_disease`, `call_vet` | `src/farmbench/tools/livestock/registry-livestock.ts:3560-3590`; `src/farmbench/tools/livestock/livestock.ts:92-100` | source-verified (registration) |
| Vaccinate/deworm | `husbandry_task` | species husbandry tasks | `src/farmbench/tools/registry/animal-care.ts` | source-verified (registration) |
| Health programme | `schedule_health_programme` | tool entry | `src/farmbench/tools/registry/herd-health.ts:24-52` | source-verified (registration) |
| Diagnostic | `run_herd_diagnostic` | tool entry | `src/farmbench/tools/registry/herd-health.ts:54-90` | source-verified (registration) |
| Withdrawal at sale | `livestockSaleGate` | `WITHDRAWAL_ACTIVE` / `COHORT_MIXED_WITHDRAWAL` | `src/farmbench/engine/livestock-sale-gate.ts:100-116`, `:239-330`, `:476` | source-verified |
| Standstill/quarantine | `livestockSaleGate` | `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK` | `src/farmbench/engine/livestock-sale-gate.ts:123-146` | source-verified |
| Movement certificate | `livestockSaleGate` | `CERTIFICATE_REQUIRED` | `src/farmbench/engine/livestock-sale-gate.ts:130-136` | source-verified |
| Poultry breeding | hatchery | `breedingSpeciesForHerd` returns null for layer/broiler | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1710-1720` | source-verified |
| Egg eligibility | chore | `checkLivestockSaleAllowed` blocks collection | `src/farmbench/engine/species-husbandry.ts:425-445` | source-verified |

## What works

- Poultry have no gestation path: `breedingSpeciesForHerd` returns null for layer/broiler, so reproduction is the incubator/hatchery (`set_eggs` -> 21 days -> place), which is the documented poultry route.
- The sale gate is shared by all livestock outlets and returns specific codes with enabling tools (`WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `CERTIFICATE_REQUIRED`).
- Egg collection itself refuses when the flock is under withdrawal, so tainted eggs are not booked.

## What is broken or missing

- **Poultry-specific recovery is thin.** There is no layer/broiler vaccination schedule or disease profile in the poultry engine; the only health inputs are the generic livestock disease tick, husbandry tasks and the herd-health tools. The hatchery has a contamination draw (8%) but no treatment or sanitation action.
- **The incubator hatch has no health gate.** `advanceHatcheryNight` draws fertility and contamination, but a diseased flock can still set eggs and the hatch is not tied to the herd's disease state (`src/farmbench/engine/poultry.ts:392-459`).
- **Standstill blocks egg collection but not feeding/water**, which is correct; however, the egg *sale* has its own gate through `sell_product`, so an agent can hold contaminated eggs after standstill clears. The sale-side checks are in `sellLivestockProduct` (traceability/residue), not in the poultry chore.
- **`run_herd_diagnostic` and `schedule_health_programme` were only verified as registered**, not traced into the Night; their effect on poultry is unconfirmed without a probe.

## Verdict for this stage

Partially functional: withdrawal/standstill gates are real and shared, but poultry-specific health and hatchery sanitation are shallow.

## Fixes

1. Gate `set_eggs`/hatching on herd health and disease state (a contaminated or sick flock should fail or reduce hatch), and expose a sanitation action.
2. Add a poultry vaccination/deworming schedule row to the species husbandry table.
3. Publish the active standstill/withdrawal on `manage_poultry status` so the agent sees why collection is blocked.

## Regression scenarios

- Positive: treating a flock records a withdrawal, egg collection is refused with the remaining ticks, and it is allowed again after the ticks elapse.
- Negative: a standstill does not block feeding/watering; a quarantined flock cannot be sold.
