# Stage 1 — Orientation

Target run context for every claim below: seed `1`, ruleset `realism_v1`,
livestock detail `individual`, opening scenario `buildStartingState` (one
60-head layer herd), horizon 365 days / 1,460 ticks. Evidence is
**source-verified** only; no runtime probe was authorized.

## Scope

`get_herd_status`, `get_observation`, `manage_livestock action=inspect`,
`growth_curve`, and `reserves` should discover species, age, condition, health,
feed/water cover, breeding status, gestation day, calving risk, and neonatal
state; livestock tools should unlock only after ownership; cohort/individual
paging must not hide sale or withdrawal blocks.

## Evidence matrix

| Requirement | Public tool/action + schema | Registration / availability | Handler | Engine/source of truth | Persisted state / invariants | Observation/alert | Evidence |
|---|---|---|---|---|---|---|---|
| Herd summary | `get_herd_status` (inputSchema: `herd_id`, `detail: herd\|cohort\|individual`, `cursor`, `limit<=25`) | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 130, phase `*`, read-only) | `herdStatus` in `foundation.ts` | reads `HerdState` + `damSideDystociaRisk`, `colostrumStatus`, `bcsTrend`, `careStatus` | no mutation; response fields `breeding.status/daysBred`, `dystociaRisk`, `colostrum`, `withdrawal`, `alerts` | `get_observation` also carries these views | source-verified |
| Herd detail | `manage_livestock action=inspect` (`herdId`, optional `cohortId`/`animalIds`/`tag`) | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81, phase `M/A/E`, `available: state.livestock.length>0`, prerequisite `livestock`) | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | returns `HerdState` or scoped `individuals`/`cohorts` | `parseAnimalScope` rejects unknown ids | scoped response; no paging cap on this read | source-verified |
| Age/condition/health | `get_herd_status` + `manage_livestock action=inspect` | same | same | `conditionScore` derived through `conditionScoreFromHealth` when absent; `avgWeightKg` may be `null` | `assertHerdDepth` validates `conditionScore` 1..5 and health 0..100 | `weightEstimated`, `conditionScore`, `healthPct` | source-verified |
| Feed/water cover | `manage_livestock action=reserves` (`tMinC`, `heatedWater`) | same order 81 entry, dispatch to `manageLivestockDepth` | `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | `reserveQualityReport`; live `feedReserveKg`/`waterReserveL`/`feedReserveValueCents` | no mutation; `get_herd_status` also computes `reserves` from persisted state | `reserves.alerts` + `get_herd_status.alerts` (`RESERVE_ALERT`) | source-verified |
| Growth curve | `manage_livestock action=growth_curve\|age_class` | same | `manageLivestockDepth` | `speciesStageReport(species, ageDays, weightKg)` | **`ageDays` = `herd.daysSinceBirth ?? ageFromWeightDays(...) ?? 0`** — see F-01 | returns `ageClass`, `daysToMarket`, `dailyGainKg`, `feedConversionRatio`, `matureWeightKg` | source-verified |
| Breeding status / gestation day | `get_herd_status.breeding` (`status`, `daysBred`); `get_observation` `calvingDue` | foundation + observe | `herdStatus`; `buildObservation`/`herdDetailView` | `HerdState.breeding`; scheduled `parturition` row | `breeding.daysBred` increments in `advanceHerdGestation` | `herd.breeding`, observation `calvingDue` with `dueDay`/`dueYearIndex`/`forecastOnly` (C-02 confirmed) | source-verified |
| Calving risk | `get_herd_status.dystociaRisk`; `get_herd_status.alerts` `CALVING_RISK` | foundation | `herdStatus` | `src/farmbench/engine/care.ts#damSideDystociaRisk` | read-only | `CALVING_RISK` alert carries `enablingTool: manage_livestock`, `requires: assist_birth` | source-verified |
| Neonatal state | `get_herd_status.colostrum`; `get_observation` colostrum | foundation + observe-views | `herdStatus` | `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus` | read-only; `colostrum.newborns/calvesFed/calvesMissed/reserveL` | `COLOSTRUM_WINDOW_OPEN` alert names `give_colostrum` | source-verified |
| Withdrawal visibility in paged detail | `manage_livestock action=inspect` with `cohortId`/`animalIds` and `get_herd_status detail=individual` | registry + foundation | `manageLivestock`, `herdStatus` | `saleGateForHerd` / `checkLivestockSaleAllowed`; per-animal `withdrawal` fields | paging slices are returned with their own withdrawal fields; herd-level withdrawal is still published on `get_herd_status` | `withdrawal` stays on the herd record | source-verified |
| Ownership gating | 9 tools hidden by `LIVESTOCK_ONLY_TOOLS` in `src/farmbench/tools/registry.ts#availableToolsForState` | `availableToolsForState` | — | `hasDomain(state,'livestock')` because `state.livestock.length > 0` | — | tool list omits `schedule_sync_protocol`, `transfer_embryo`, `sell_product` (except product inventory), `send_to_processing`, etc. | source-verified |
| Ownership gating gap | `give_colostrum` | **Not in `LIVESTOCK_ONLY_TOOLS`**, no `available` predicate; phase `*` | `foundation.ts` → `manageLivestock action=colostrum` | `manageLivestock` returns `UNKNOWN_ID` when `herdId` missing | pre-ownership returns `UNKNOWN_ID` | advertised while farm has no livestock | source-verified (F-06) |

## Functional gates

| Gate | Result |
|---|---|
| Exposed | Pass for `get_herd_status`, `inspect`, `reserves`, `growth_curve`; **partial** for `give_colostrum` (visible pre-ownership, F-06) |
| Reachable | Pass — requires a purchased herd; all reads reachable |
| Executed | Pass (source) — handlers are live and mutate nothing on reads |
| Effective | Pass except `growth_curve` age (F-01) |
| Observable and recoverable | Pass — alerts name enabling tools; paging keeps withdrawal |
| Settled and durable | N/A (read-only stage) |
| Repeatable | N/A |

## Findings triggered here

- **F-01 (Critical)** — `growth_curve` (and descendent gates) read
  `HerdState.daysSinceBirth` as the young-stock age. After an unassisted Night
  calving the field is undefined or the dam's mature age (see stage 6).
- **F-06 (Medium)** — `give_colostrum` is provider-visible before any livestock
  ownership.
- **F-09 (Low)** — `get_observation.calvingDue` can show a stale `BREED-` row
  on rebreeding.
