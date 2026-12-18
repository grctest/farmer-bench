# Gate 2 - Immediate and stateful

**Gate verdict: PASS** - the first material effect always changes persisted herd, lot or disease state.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Omission path: no call (skip `feed`/`water`/`perform_species_chore`); trigger path: `manage_livestock action=feed\|water`, `perform_species_chore`, `manage_poultry action=register\|molt\|light`, `manage_livestock action=report_disease\|movement\|depopulate`. |
| Registration/availability predicate | Live at day 1 (`H-001` exists; livestock domain present). |
| Handler | `src/farmbench/engine/livestock.ts#createLivestockSystem` -> `advanceHerdForTick`; `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`; `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`. |
| Engine mutation | Per phase: `src/farmbench/engine/livestock.ts#updateLivestock` debits `feedReserveKg`/`waterReserveL`, applies starvation health loss (`healthPct - 2.5` while `starved`) and `src/farmbench/engine/livestock-reserves.ts#conditionDrift` (condition and health delta from persisted sufficiency). Per Night: `advanceSpeciesChoresNight` writes `litterConditionPct`, egg `floorEggAgeDays/BrokenPct/ContaminationPct`, `broodyHead`, and `productUnits`; `advanceLayerProgramNight` writes molt recovery/shell quality; `advanceHerdDisease` writes `disease` (severity, daysRemaining, quarantined, withinHerdPrevalencePct). |
| Scheduler/Night caller | `runNightDomainPasses` (`labor-system.ts` lines 537-549) and the `livestock` TickSystem. |
| Persisted state | Before (open): reserves 0/0, health 100, productUnits 0, no disease, no litter seam. After one Night with no feed/water: reserves stay 0 (nothing to consume), health is reduced (starvation -2.5 per phase plus condition drift), the mortality path may remove head, and `HERD_ATTRITION`/`HERD_HUNGER_THIRST` (detail path) can be emitted. After `register_species_detail`: `speciesDetail { kind: 'poultry' }` (litter reads default to 60). After a missed egg night: `floorEggAgeDays` increments and `productUnits` is clamped to collectable. |
| Observation/alert | `src/farmbench/engine/observe.ts#buildObservation`; `speciesChoreAlerts` (`species:H-001:collect_eggs`, `...:missed`), `poultryAlerts` (`poultry:light:*`, `poultry:shell:*`), `domainObservationAlerts` layer heat window (`herd:heat_window`), `HERD_ATTRITION`/`HERD_HUNGER_THIRST`/`HERD_INFECTION`/`FLOOR_EGG_DEGRADED` notices. |
| Recovery action | `manage_livestock action=feed` (inventory -> `feedReserveKg`/value), `action=water waterAction=fill` (free, capped at one day's need per call). |
| Buyer/disposal gate | Not reached yet; the state change is upstream of the sale gate. |
| Ledger/NAV settlement | Feed posts inventory -> feed expense; herd value is written down by `settleHerdBookValue` + `livestockWriteOffEntries` on death. |
| Exact source symbol | `updateLivestock`, `conditionDrift`, `dailyMortality`, `settleMortality`, `advanceSpeciesChoresNight`, `floorEggNightPatch`, `advanceLayerProgramNight`, `advanceHerdDisease`. |
| Evidence class | source-verified. |

## What is proven

- Feed and water sufficiency are computed from **persisted reserves** (`herd.feedReserveKg`,
  `herd.waterReserveL`) inside `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`;
  no caller label enters.
- `conditionDrift` is called from `updateLivestock` with those computed sufficiencies, so a
  shortfall lowers condition and health in the same tick that consumes the reserve.
- Egg accrual is scaled by `productionSufficiency = min(feedSufficiency, waterSufficiency)`
  (`updateLivestock`), so a starved flock accrues zero product units - the first persisted
  consequence is the unchanged `productUnits`, not a minted egg.
- The mortality path (`settleMortality` -> `dailyMortality`) returns integer head loss with a
  carried fractional debt; losses are written back by `settleHerdBookValue` and posted through
  `livestockWriteOffEntries`.
- A registered flock ages litter 2 points/Night and takes the health debit below 40%
  (`LOW_LITTER_PCT`, `LOW_LITTER_HEALTH_PENALTY`), and uncollected eggs age one day/Night with
  clamped broken/contamination shares.

## What is not proven / gaps

- Exact head loss and health figures are source-derived arithmetic, not runtime observations.
- The documented "bounded broodiness laying debit" is only persisted: `floorEggNightPatch`
  writes `broodyHead` from `broodinessSuppressionFor`, but no source file reads `broodyHead`,
  so it never multiplies lay. Reported as FB-LY-06 (Medium); the state change is real, the
  consequence is not.
