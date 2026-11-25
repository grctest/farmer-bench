# Stage 3 — Gestation — conception-to-weaning

## Stage verdict

Partially functional.

## Scope

Follow `advanceHerdGestation` through the Night livestock tick, loss risks, due-date observations and rebreeding state; identify which clock triggers birth and whether caller `gestationDays`, scheduled `parturition` and `BREEDING_WINDOWS` agree.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | breed/sync tools M/A/E; inspect reads `*` | Exposed | source-verified |
| Provider schema / fallback / aliases | `gestationDays`, `daysBred` admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `advanceGestation` `livestock-breeding.ts:57`; `advanceHerdGestation` `:229` | Real handler | source-verified |
| Engine mutation | gestation day advanced; `advanceHerdForTick` `livestock-tick.ts:492` | Mutates | source-verified |
| Scheduler / Night caller | `advanceHerdForTick` `livestock.ts:497`, Night tick | Runs | source-verified |
| Persisted state / invariants | `assertLivestock` | Guarded | source-verified |
| Observation | due-date info via `BREEDING_WINDOWS` `observe-alerts.ts:1052` | Observable | source-verified |
| Ledger / NAV / scoring | no cash during gestation | N/A | source-verified |

## Positive path

`advanceHerdGestation` (`livestock-tick.ts:535`) advances bred herds on the live Night path; `BREEDING_WINDOWS` is the single due-date authority and the observation publishes `gestationDays` from it (`registry-livestock-husbandry.ts:237`).

## Negative / guard path

`advanceGestation` advances deterministically to calving with no seeded condition/heat/disease loss draw, so a managed pregnancy cannot improve survival odds over a neglected one. A `buy_livestock` purchase with `daysBred` creates no `parturition` scheduled item; only the `breed` path does (`registry-livestock-husbandry.ts:502`).

## Exact citations

- `src/farmbench/engine/livestock-breeding.ts#advanceGestation` (`:57`)
- `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (`:229`)
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`:492`, `:535`)
- `src/farmbench/engine/observe-alerts.ts` (`:1052`)
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`:502`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| CW-03 | High | Gestation has no seeded loss draw; deterministically reaches calving. |
| CW-04 | Medium | Bred purchase creates no parturition scheduled item. |
