# Stage 1 — Orientation — conception-to-weaning

## Stage verdict

Partially functional.

## Scope

Use `get_herd_status`, `get_observation`, `manage_livestock action=inspect`, `growth_curve` and `reserves` to discover species, age, condition, health, feed/water cover, breeding status, gestation day, calving risk and neonatal state, with tools unlocking only after ownership.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `livestockToolEntries` `tools/livestock/livestock.ts`; `foundationToolEntries`; `hasDomain('livestock')` gating `registry.ts:508` | Exposed | source-verified |
| Provider schema / fallback / aliases | `herdId`, `species`, `head`, `detailLevel` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, livestock-only tool set `registry.ts:479-509` | Enforced | source-verified |
| Handler | `manageLivestock`, `manageLivestockDepth`, `foundation` reads | Real handler | source-verified |
| Engine mutation | None (read-only) | N/A | source-verified |
| Scheduler / Night caller | Night livestock tick | Runs | source-verified |
| Persisted state / invariants | `assertLivestock` `invariants.ts:116` | Guarded | source-verified |
| Observation | `buildObservation`, `livestockNavValueCents` `zone-observability.ts:304` | Observable | source-verified |
| Ledger / NAV / scoring | herd value in NAV | Settled | source-verified |

## Positive path

`get_herd_status` exposes breeding status and gestation; `foundation.ts:239` publishes `damSideDystociaRisk` with `sireWeightKnown` and a severity, and `observe-alerts.ts:1220` emits a colostrum-window alert when `windowOpen && unFed > 0`. `bcsTrend`/`weightAtAgeKg` are live in animal-care reads.

## Negative / guard path

Cohort/individual reads require explicit ids and `resolveLivestockDetail` rejects non-herd detail under `standard`; a caller cannot surface hidden newborn records without the right detail level. No runtime probe verified paging under `realism_v1`.

## Exact citations

- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`
- `src/farmbench/tools/registry/foundation.ts` (`:239`)
- `src/farmbench/engine/observe-alerts.ts` (`:1220`)
- `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (`:304`)
- `src/farmbench/engine/state/invariants.ts#assertLivestock` (`:116`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| — | — | No orientation-specific open finding; livestock gating and reads are present in current source. |
