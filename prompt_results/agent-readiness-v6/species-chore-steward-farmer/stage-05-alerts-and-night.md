# Stage 5 — Alerts and Night effects

**Stage verdict: fully functional for alert disclosure and Night execution, source-verified.** Due-work notices, litter decay, brooder expiry, missed-chore notices, floor-egg aging, and egg cold-chain stepping all have a live Night caller. No new finding at this stage; the defects SC-01/SC-02/SC-05 surface here as consequences.

## Complete trace

| Gate | Current truth | Evidence class | Exact symbol |
|---|---|---|---|
| Public tool / action | `get_species_status` (due count + per-herd detail), `get_observation` (alerts + `speciesChoreView`), `get_notices`. No dedicated "species alert" mutation tool. | source-verified | `tools/registry/species-husbandry.ts:79-108`; `tools/registry/observe.ts`; `lat.md/tool-catalog.md:15` |
| Availability predicate | Read tools phase `*`; Night pass is not tool-driven. | source-verified | registry phase fields; `species-husbandry.ts:941` |
| Handler / alert producer | `speciesChoreAlerts` walks every herd: pen-cleaning due, neglect, guardian yard-siting, and every `SPECIES_CHORES` row due/missed with enabling tools. `speciesChoreProjection` caps 8 rows. `poultryNextActions` and `predationAlerts` merge alongside. | source-verified | `species-husbandry.ts#speciesChoreAlerts:666-774`, `#speciesChoreProjection:780-801`; `observe-views.ts:5054,5063-5066`; `observe.ts:4481-4482` |
| Night caller — **live** | `runNightDomainPasses` calls `advanceSpeciesChoresNight(next, clock)` at a fixed point after `advanceHerdWorkNight` and before `advanceHerdIncidentsNight`/`settleDueContractorBookings`; `createLaborSystem` invokes `runNightDomainPasses` when `clock.phase === 'night'`. **This closes the prior "dead caller" finding.** | source-verified | `engine/labor-system.ts:548,520-558,1173-1175`; `engine/systems.ts:193` |
| Engine mutation | Night pass: (1) floor-egg aging per layer herd; (2) poultry litter −2/night and −2 health below 40%; (3) brooder temp expiry after 7d and −1 health out of band; (4) bounded `SPECIES_CHORE_MISSED` notices keyed by id; (5) egg-lot grade stepping with `EGG_STALE`/`EGG_COLD_CHAIN` notices. | source-verified | `species-husbandry.ts#advanceSpeciesChoresNight:937-1081`, `#floorEggNightPatch:861-934` |
| Persisted state / invariants | All mutations land back on `state.livestock`/`state.inventory`/`state.notices` returned by the pass; notice ids use `uniqueNoticeId`; grade steps never upgrade (`eggStoredGradeRank` ordering). | source-verified | `species-husbandry.ts:918-931,1001-1011,1055-1071` |
| Observation / alert | `FLOOR_EGG_DEGRADED`, `SPECIES_CHORE_MISSED`, `EGG_STALE`, `EGG_COLD_CHAIN` notices name enabling tools (`perform_species_chore chore=collect_eggs`, `sell_product product=eggs`); due/missed rows carry `enablingTool`. | source-verified | `species-husbandry.ts:926-931,1009-1010,1062-1068` |
| Ledger / NAV settlement | Night pass posts **no** ledger entries; health/grade changes flow into NAV via `livestockNavValueCents` health ratio and inventory lot value. Missed-chore notices have no direct cash penalty — the health penalty is the consequence. | source-verified | `zone-observability.ts:320-360`; `scoring.ts:771-775` |

## Owner-only vs hired-crew farms

`runNightDomainPasses` is collected in one shared helper and called unconditionally at Night from `createLaborSystem`; the absence of `state.labour` does **not** skip the species pass (`labor-system.ts:1173-1175`). Owner-only and hired-crew farms both run `advanceSpeciesChoresNight`. **Source-verified**, consistent with `lat.md/machinery-labor.md#Labor`.

## Notice / alert comparison

| Surface | Due work | Litter / brooder | Walk / siting | Enabling tool |
|---|---|---|---|---|
| `speciesChoreAlerts` | per-chore due + `:missed` rows | includes penalty in message | yard-siting row for working dogs | `perform_species_chore choreId=…`, `manage_predation action=assign_guardian` |
| `get_species_status` | `due` count + per-herd raw detail (`litterConditionPct`, `brooderTempC`, last-chore days) | raw fields | yard detail via herd projection when registered | derived by agent from detail |
| `get_observation` | `speciesChoreView.chores` (8-cap) + merged alerts | via projected detail | via merged alerts + `poultryNextActions` | `enablingTool` on every alert |

All three are **source-verified**; truncation risk is bounded by the 8-row projection and the prompt's 8-critical-alert floor (`lat.md/finance.md#Idempotent settlement and observation parity`), mitigated by `get_species_status` per-herd detail.

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Live Night caller for `advanceSpeciesChoresNight` | source-verified | `labor-system.ts:548,1174` |
| Litter decay / brooder expiry / missed notices run | source-verified | `species-husbandry.ts:960-1011` |
| Floor-egg and egg cold-chain Night effects run | source-verified | `species-husbandry.ts:861-934,1027-1072` |
| Owner-only and hired-crew both run the pass | source-verified | unconditional Night call in `createLaborSystem` |
| Night behavior on a seeded 365-day run | not probed | no dispatcher probe |
