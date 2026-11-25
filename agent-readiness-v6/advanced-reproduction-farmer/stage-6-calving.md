# Stage 6 — Calving

## Stage verdict

Partially functional. Assisted `bred` herds enter the same Night gestation and birth path as natural services, including colostrum tracking and herd head gain, but no scheduled parturition is created so `get_herd_status.calvingDue` stays null for these pregnancies (source-verified; runtime not re-probed).

## Scope

Trace assisted conceptions through gestation, scheduled/Night birth processing, live births, colostrum reserves and herd value.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | No calving tool; births are Night-driven. Read side at `src/farmbench/tools/registry/foundation.ts#herdStatus` (:482-508). | source-verified |
| Provider schema / fallback / aliases | Read-only `herdId`/`detail` fallback; no caller-controlled gestation arguments. | source-verified |
| Dispatcher validation | Not applicable to the Night path. | source-verified |
| Handler | `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (:229-268) on `breeding.status==='bred'`. | source-verified |
| Engine mutation | `advanceGestation` (:57-75) increments `daysBred` and flips to `lactating` at `BREEDING_WINDOWS` gestation (cow 283, ewe 147); `advanceHerdGestation` adds `REPRODUCTION_CURVES` litter head and resets `daysSinceBirth`; `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` (:345-362) sets colostrum newborn reserve; `src/farmbench/engine/livestock-tick.ts:535,1119` calls both. | source-verified |
| Scheduler / Night caller | `advanceHerdGestation` requires `phase==='night'`; tick system assembled by `src/farmbench/engine/systems.ts#createStandardSystems` :192. | source-verified |
| Persisted state / invariants | `breeding`, `head`, `daysSinceBirth`, `colostrum`; `src/farmbench/engine/state/invariants-livestock.ts:77-94` checks colostrum bounds. | source-verified |
| Observation | `get_herd_status` exposes `gestationDays`, `calvingDue`, `colostrum`, `newborn`; `src/farmbench/engine/observe-alerts.ts:1059` publishes calving-window notices. | source-verified |
| Ledger / NAV / scoring | Head and condition changes priced by `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` inside `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

A successful timed AI sets `daysBred=0`; each Night increments it; at day 283 the herd becomes `lactating`, gains calves, records newborns for colostrum and raises terminal herd value.

## Negative / guard path

Failed AI leaves `breeding` open, so no gestation accrues; a dry dairy cow's lactation clock is held at 305 (`src/farmbench/engine/livestock-breeding.ts:236-242`).

## Citations

`src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, `#BREEDING_WINDOWS`; `src/farmbench/engine/livestock-tick.ts:535,1119`; `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` (:345-362); `src/farmbench/tools/registry/foundation.ts:482-508`.

## Stage findings

- **AR-05 — Medium:** `foundation.ts#herdStatus.calvingDue` requires a scheduled item with id `BREED-{herdId}-...`; `advanceReproductionNight` and `transferEmbryo` only write `breeding`, so the assisted-cohort due date is never observable even though gestation itself runs.
