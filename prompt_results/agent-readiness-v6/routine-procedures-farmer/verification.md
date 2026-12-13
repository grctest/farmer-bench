# Verification - routine-procedures farmer

## Fixed setup

No runtime was executed. Every claim is **source-verified**; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm"), herd detail level and horizon (365 days); no profitability claim is made here.

## What was verified (source-verified)

- `manage_livestock` single entry and routine action dispatch (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1384-1440`, `:1585-1600`).
- Procedure table, species gate, skill gate, seeded draw, per-head cost, records, cap and ids (`src/farmbench/engine/routine-husbandry.ts:39-361`); stream `husbandry.routine` in `src/farmbench/core/rng.ts#RNG_STREAMS`.
- Skill/specialty/certification recovery (`routine-husbandry.ts:125-180`; `src/farmbench/engine/workforce.ts`; `src/farmbench/tools/registry/labor-training.ts:26`; `src/farmbench/tools/registry/workforce.ts:37`).
- Downstream consumers: welfare index, sale multiplier, observation, sale pricing (`src/farmbench/engine/livestock-welfare.ts:198`, `:234-245`, `:305`; `src/farmbench/engine/observe.ts:533-540`; `src/farmbench/engine/livestock-sale-gate.ts:151`, `:499`; `src/farmbench/tools/livestock/registry-livestock.ts:2618-2620`, `:2797-2799`).
- Vet interplay: `call_vet`, `pregnancy_check`, `assist_birth`, `treat` share `recordTreatment` and the withdrawal sale gate.
- `pen_cleaning` has no public action while the species-husbandry alert names it (`src/farmbench/engine/species-husbandry.ts:680-686`).

## What was not verified

- Any runtime behaviour or profitability.
- Whether the `pen_cleaning` alert is expected to be served by `remediate_pen`; the code paths are distinct.

## Queries used

- grep `ROUTINE_PROCEDURES|procedureAllowsSpecies|routineOperatorSkill|applyRoutineProcedure|MAX_PROCEDURES_PER_HERD|followUpDueDay|ROUTINE_SAFETY_CERTIFICATION` in `src/farmbench`.
- grep `procedureAdjustedSaleCents|procedureSaleMultiplier|husbandryProcedureScore|welfareIndex|pen_cleaning|remediate_pen` in `src/farmbench`.
- Reads of `engine/routine-husbandry.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock.ts`, `engine/livestock-welfare.ts`, `engine/livestock-sale-gate.ts`, `engine/species-husbandry.ts`, `engine/care.ts`, `engine/workforce.ts`, `tools/registry/foundation.ts`, `tools/registry/animal-care.ts`.

## Evidence summary

- Source-verified: all stage mechanics and all three findings.
- Committed-artifact: `lat.md/livestock-systems.md#Routine procedures`, `#Welfare and husbandry`.
- Runtime-probed: none.
- Historical: RP-01 confirmed resolved; RP-02 re-confirmed; RP-03 re-confirmed with the new `pen_cleaning` detail.
