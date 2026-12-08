# Stage 5 — Creep zones

Does `assessCreepZone` give young stock feed access and shelter, and does warmth reduce losses?

## What works

- `assessCreepZone` (`src/farmbench/engine/livestock-ration.ts:700-716`) returns `CREEP_OK` when warmed, otherwise `CREEP_CHILLED` with `pigletLossHead = max(1, ceil(piglets * 0.25))`.
- The husbandry pass calls it for swine herds that are farrowing or have piglets (`src/farmbench/engine/livestock-husbandry.ts:471-483`) and adds `min(pigletHead, pigletLossHead)` to head loss plus a health penalty.
- `creepZoneWarmed` is a persisted, invariant-checked boolean (`state/herd-state.ts:315`; `state/invariants-foundation.ts:267-268`), with a facility default consulted in `livestock-welfare.ts:139`.

## What is broken or missing

- **Creep warmth is herd-level only.** `herdDiscipline` reads `herd.creepZoneWarmed` (`livestock-husbandry.ts:477`). Tracked cohorts carry their own state (`state/realism-contracts.ts:84-95` (`CohortState`), cohorts on the herd at `state/herd-state.ts:322`) but the creep assessment never consults cohort-level warmth or cohort age, so a warmed creep zone is applied uniformly to every piglet cohort, and an unwarmed one penalises cohorts that may be separately protected.
- The loss is a flat 25% of piglets irrespective of temperature, beddding or shelter; it does not interact with `assessColdWetNewborn`.
- No feed-access component is modelled: the function only reads warmth, not whether piglets can reach the creep feed.

## Evidence

- `src/farmbench/engine/livestock-ration.ts:700`
- `src/farmbench/engine/livestock-husbandry.ts:471`
- `src/farmbench/engine/state/herd-state.ts:315`
- `src/farmbench/engine/state/realism-contracts.ts:84`
- `src/farmbench/engine/livestock-welfare.ts:139`
