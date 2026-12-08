# Verification record — herd-work-day farmer

## What was verified

- `manage_herd_work` is one registry entry (`tools/registry/herd-work.ts:88`) with actions schedule/weigh/trim/hoof_trim/drench/status; `trim` aliases to `hoof_trim` (`:133`); mutating actions require a qualified stock operator (`:79-126`).
- `scheduleHerdWorkDay` validates herd, caps, cash and due day, posts `labor`/`cash`, and appends a session; it creates no work order (`engine/herd-work.ts:246-315`).
- `runWeighSession` derives the reading from persisted `avgWeightKg` or species `DEFAULT_CULL_WEIGHT_KG` with seeded ±3% noise; caller weight is not read (`:339-351`; `engine/livestock-breeding.ts:116`).
- `DEFAULT_CULL_WEIGHT_KG` is a per-species record (HW-05 prompt note confirmed species-specific).
- Drench FEC is derived from `parasiteProgramme` or a completed diagnostic task; caller `fecEpg`/`daysSinceFec` are echoed as ignored (`tools/registry/herd-work.ts:25-76,180-190`).
- `runDrenchDecision` uses `drenchEfficacy` from `livestock-husbandry.ts:949`, compounds resistance bounded 0..1, and records a withdrawal treatment (`:443-557`).
- `advanceHerdWorkNight` is called from `createLaborSystem` (`labor-system.ts:513`); it warms the fridge without power and counts excursions (`herd-work.ts:559-597`).
- `vaccineEfficacy` is `max(0, 1 - excursions*0.1)` (`vaccine-efficacy.ts:6-9`), consumed by `herd-health-programme.ts:333`, not by the disease tick.
- `nextBcsHistory` requires an existing history to append (`livestock-depth.ts:149-162`).
- `conditionDrift` (`livestock.ts:317`), `bodyConditionScore` (`livestock-tick-helpers.ts:288`), `bcsTrend` (`foundation.ts:441`, `animal-care.ts:907,977`) and `feedHazardTrigger` via `feedHazard` (`livestock-depth.ts:129`) all have production callers.

## What was NOT verified

- No dispatcher probe, model provider, `bun test`, check chain or `lat` CLI. Runtime is **not re-probed**.
- A full 365-day muster season, repeated weigh/drench cycles across a year boundary, terminal NAV or persona profitability.
- Whether `avgWeightKg` changes flow to every auction/processor valuation outlet.

## rg / grep queries used

- `advanceHerdWorkNight|DEFAULT_CULL_WEIGHT_KG|drenchEfficacy|bodyConditionScore|bcsTrend|feedHazardTrigger|conditionDrift|nextBcsHistory|vaccineEfficacy`
- `bcsTrend\(|feedHazardTrigger\(|bodyConditionScore\(|conditionDrift\(`
- direct reads of `engine/herd-work.ts`, `tools/registry/herd-work.ts`, `engine/livestock-depth.ts`, `engine/livestock-husbandry.ts`, `engine/vaccine-efficacy.ts`, `engine/labor-system.ts`.

## Evidence summary

| Class | Use |
|---|---|
| source-verified | dispatch, pricing, seeded weigh, derived FEC, drench/resistance, fridge Night pass, helper callers, findings HW-01…HW-08 |
| committed-artifact | `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/machinery-labor.md` |
| runtime-probed | none |
| historical | prior HW-01/HW-02/HW-04/HW-05 notes in the prompt |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified every finding against current source; no runtime was re-probed (no dispatcher probe authorized).

- **Re-verified (source-verified):** HW-01 (`engine/herd-work.ts#scheduleHerdWorkDay` `:246-315`, no scheduler order/cancel), HW-02 (`tools/registry/herd-work.ts:106-126` and success branches), HW-04 (`engine/herd-work.ts#checkVaccineFridge` `:560-581`; `engine/vaccine-efficacy.ts:6-9`), HW-06 (no `cancel` action), HW-07 (`engine/herd-work.ts:507-514`; `engine/livestock-health.ts:196-220`), HW-08 (`lat.md/` listing).
- **Corrected:** HW-03 - `advanceHerdForTick` omits the optional `vaccineEfficacy` (`livestock-tick.ts:1102-1132`), but efficacy already reaches disease via stored vaccination records (`herd-health-programme.ts:333-355`; `livestock-disease.ts:97-123`); re-graded Medium -> Low.
- **Invalidated:** HW-05 - `engine/herd-work.ts:357-358` passes `?? []`, so `nextBcsHistory` (`livestock-depth.ts:155-161`) seeds an untracked herd; the proposed fix is already implemented.
- **New:** NEW-01 - `MAX_HERD_SESSIONS` counts completed sessions forever (`herd-work.ts:47,259-261`), permanently locking booking after 24 lifetime sessions.
- **Could not re-verify:** downstream auction/processor valuation of `avgWeightKg`, a full 365-day muster season, and persona profitability (runtime not re-probed).

Grep/read queries used: `vaccineEfficacy` across `src/farmbench`; `advanceHerdDisease` in `livestock-tick.ts`; `nextBcsHistory` callers; `manage_fridge|fridgeService|restock|refund` across the engine; `workOrder|scheduler` in the herd-work files; direct reads of `engine/herd-work.ts`, `tools/registry/herd-work.ts`, `engine/vaccine-efficacy.ts`, `engine/livestock-depth.ts`, `engine/livestock-disease.ts`, `engine/herd-health-programme.ts`, `engine/livestock-health.ts`, `engine/labor-system.ts`, `engine/livestock-tick.ts`.

Evidence-class summary: source-verified for all enhanced findings; committed-artifact unchanged; runtime-probed none; historical unchanged.
