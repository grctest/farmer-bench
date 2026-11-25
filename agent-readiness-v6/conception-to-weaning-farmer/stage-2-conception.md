# Stage 2 — Conception — conception-to-weaning

## Stage verdict

Partially functional.

## Scope

`manage_livestock action=breed` accepts `method=natural|ai`, semen/heat/tank/sire/technician inputs and `gestationDays`; `schedule_sync_protocol` accepts ovsynch/presynch/co_synch and resolves timed AI on its published date at Night.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `breedLivestock` `registry-livestock-husbandry.ts:213`; `schedule_sync_protocol` in `advancedReproductionToolEntries` | Exposed | source-verified |
| Provider schema / fallback / aliases | `method`, `protocol`, `semenId`, `gestationDays`, `head` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, `BREEDING_WINDOWS` readiness `livestock-breeding.ts:32` | Enforced | source-verified |
| Handler | `breedLivestock` `:213`; `scheduleSyncProtocol` `advanced-reproduction.ts:133` | Real handler | source-verified |
| Engine mutation | conception fee, tank use, breeding state; `conceptionProbability` `:386/:565` | Mutates | source-verified |
| Scheduler / Night caller | `advanceReproductionNight` `advanced-reproduction.ts:197` via `labor-system.ts:553` | Runs | source-verified |
| Persisted state / invariants | `assertLivestock` | Guarded | source-verified |
| Observation | conception probability in result `data` | Observable | source-verified |
| Ledger / NAV / scoring | service fees post to ledger | Settled | source-verified |

## Positive path

AI service calls seeded `conceptionProbability` (`livestock-ration.ts:415`) with `tMaxC` from field weather; `SYNC_PROTOCOLS` (`advanced-reproduction.ts:23`) publishes AI dates and `advanceReproductionNight` resolves timed AI on the published date, not necessarily the next Night. Failed AI leaves the herd open and does not mint a calf.

## Negative / guard path

The handler comment at `registry-livestock-husbandry.ts:334` states natural service always settles: natural breeding has no seeded conception failure and no loss RNG, so a neglected natural-service program is as fertile as a managed one. Caller-supplied `gestationDays` is replaced by `BREEDING_WINDOWS[species]?.gestationDays ?? gestationDays` (`:263`), which is the correct authority but leaves the alias misleading.

## Exact citations

- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` (`:213`, `:334`, `:386`, `:565`)
- `src/farmbench/engine/livestock-ration.ts#conceptionProbability` (`:415`)
- `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` (`:133`)
- `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (`:197`)
- `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` (`:32`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| CW-02 | High | Natural service always settles; no seeded conception failure. |
