# Stage 5 — Alerts and Night effects

## Stage verdict

Partially functional. `speciesChoreAlerts` reach `get_species_status` and `get_observation`, but `advanceSpeciesChoresNight` — which owns litter decay, brooder expiry, missed-chore notices and health penalties — has no caller in any Night system, owner-only or hired-crew (source-verified; runtime not re-probed).

## Scope

Compare `speciesChoreAlerts`, `get_species_status` and `get_observation`; then trace `advanceSpeciesChoresNight` and search every caller. Verify litter decay, brooder expiry, missed-chore notices and neglect penalties actually run on owner-only and hired-crew farms.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_species_status` phase `*`; alerts exposed read-only via `observe-views.ts:1779`. | source-verified |
| Provider schema / fallback / aliases | No Night arguments; read-only. | source-verified |
| Dispatcher validation | `validateToolArgs`; no mutation on reads. | source-verified |
| Handler | `speciesChoreAlerts` derives due work from `last*Day` stamps with interval, cost, `+health` and `enablingTool` (:267-304). | source-verified |
| Engine mutation | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` (:329-403) would decay litter 2/night, expire an unchecked brooder, post `SPECIES_CHORE_MISSED` notices and cut health for low litter/out-of-band brooder. | source-verified |
| Scheduler / Night caller | Grep across `src/farmbench` finds only the definition; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:542-565) calls reproduction/processing/forage/hatchery/layer/predation/work-window/greenhouse/water-ops/herd-work/compliance passes but **not** species chores; owner-only path :603 and hired path :993 both share it. | source-verified |
| Persisted state / invariants | `speciesDetail` persists but is not mutated at Night; `uniqueNoticeId` used only inside the dead helper. | source-verified |
| Observation | Due alerts visible; `SPECIES_CHORE_MISSED` notices never appear. | source-verified |
| Ledger / NAV / scoring | Chore fees still post when the agent acts; no Night health decay reaches NAV. | source-verified |

## Positive path

An agent answers a due-chore alert, pays the fee and stamps the chore; `get_species_status` stops reporting it as due.

## Negative / guard path

Ignoring a chore produces no missed-chore notice and no health penalty (SC-01); on both owner-only and hired-crew farms the Night pass list is identical and omits species chores.

## Citations

`src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` (:329-403), `#speciesChoreAlerts` (:267-304); `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:542-565), `:603,993`; `src/farmbench/engine/observe-views.ts:1779`; `src/farmbench/tools/registry/species-husbandry.ts:58-83`.

## Stage findings

- **SC-01 — High:** `advanceSpeciesChoresNight` is unwired; add `next = advanceSpeciesChoresNight(next, clock)` to `runNightDomainPasses` after `advanceHerdWorkNight`, which covers both owner-only and hired-crew Night paths.
