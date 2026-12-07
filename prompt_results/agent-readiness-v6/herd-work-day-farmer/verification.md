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
