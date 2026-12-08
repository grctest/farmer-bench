# Milking parlor verification

## Method

Source-first audit of `/workspace/farmer-bench` on 2026-12-07 via direct reads and grep. No `lat` CLI, no `bun test`, no dispatcher probe, no model provider.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/data/equipment.json` (`milking_parlor`)
- `src/farmbench/tools/livestock/registry-livestock.ts` (collect/milk path)
- `src/farmbench/tools/registry/animal-care.ts`, `machinery.ts`, `machinery-repair.ts`, `machinery-logistics.ts`, `machinery-auction.ts`, `scheduler.ts`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `dairy-operations.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `housing.ts`
- `src/farmbench/engine/state/herd-state.ts`, `state/invariants.ts`
- Design intent from the `lat.md` section names cited in the prompt.

## Evidence classes used

source-verified (all findings). No committed-artifact, runtime-probed or historical claims.

## Claims not verified

- 365-day profitability and terminal-state reachability.
- Whether the dispatcher accepts every collect alias end to end.
- The exact milk loss from a parlor at condition 60 vs 90 (the factor is read, not measured).

## Runtime probes not performed

None. All runtime behaviour is "not re-probed".

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 `recommendationId` | Resolved in `fallbackArgKeysFor` |
| COMMON-08 lay-up no-op | Resolved - `lay_up_machine` returns explicit codes |
| Invariants at effect/tick boundaries | Resolved - dispatcher runs `assertStateInvariants` on post-invoke state |
| F-EQ-02 odometer in realism ruleset only | Resolved - unconditional Night pass |
| parlor-cow | Resolved - `milkedCowIds` are filtered through `checkAnimalSaleAllowed` |
| dairy-obs | Resolved - status publishes parlor/liner/vacuum/tank fields |
| no-calibration-seam | Resolved - `milking_parlor` is a calibration kind and the vacuum/liner seam is stamped |
| odom-drift | Resolved - odometer runs in the unconditional Night pass |
| MK-02 consolidated parlour-crew observation | **Still open** - MP-M1 |

## Enhancement pass

- **Re-verified from current source:** MP-M1 (`animal-care.ts:2277-2332`; `machinery.ts:786-787`), MP-M2 (`machinery-system.ts:377-383,2557-2562`; `equipment.json:970`), MP-L1 (`equipment.json:945-970`; `registry-livestock.ts:1239`), MP-L2 (`machinery.ts:390-405`), MP-L3 (`registry-livestock.ts:1292-1322`; `engine/housing.ts`).
- **New:** NEW-01 - `parlorSessionCows` accumulates for the calendar day and is never released (`registry-livestock.ts:1306-1322,1457-1465`), so a herd is capped at 6 milked cows/day; a 40-head herd is refused outright and a 4-cow herd cannot complete a second milking. Stage 5 corrected.
- **Could not be re-verified:** 365-day profitability, terminal-state reachability, dispatcher alias acceptance and the measured milk loss at condition 60 vs 90 - runtime not re-probed.
- **Queries used:** grep `parlorStalls|parlorSessionCows|parlorCrew|PARLOR_HOURS_PER_40_COWS|parlorQualified`, `parlorSession`, `hygieneFor|lastCleanoutYearIndex`, `dairy_cow`; reads of `registry-livestock.ts:1180-1499`, `animal-care.ts:2265-2344`, `machinery.ts:380-420`, `machinery-system.ts:340-383,2385-2434,2545-2604`, `catalog/data/equipment.json:940-971`, `sprayer-hygiene.ts:130-249,580-645`.
- **Evidence-class summary:** all enhancement dispositions are source-verified. No committed-artifact, runtime-probed or historical claims were added; runtime remains "not re-probed".
