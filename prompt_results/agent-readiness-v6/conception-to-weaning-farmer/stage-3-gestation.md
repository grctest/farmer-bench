# Stage 3 — Gestation

Target run context: seed `1`, ruleset `realism_v1`, opening scenario
`buildStartingState`, horizon 365 days. Evidence class: **source-verified**;
no runtime probe.

## Scope

Follow `advanceHerdGestation` through the Night livestock tick, loss risks,
due-date observations, and rebreeding state. Verify that caller
`gestationDays`, the scheduled `parturition` item, and the species
`BREEDING_WINDOWS` authority agree; identify which clock actually triggers
birth.

## Evidence matrix

| Requirement | Public tool/action + schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state / invariants | Observation/alert | Evidence |
|---|---|---|---|---|---|---|---|---|
| Gestation controller | driven by `breed`/`assist_birth` state, observed via `get_herd_status.breeding.daysBred`, `get_observation.calvingDue` | `manage_livestock` (order 81) | — | `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` calls `advanceGestation` (one day per Night); at `daysBred >= BREEDING_WINDOWS[species].gestationDays` returns `{breeding: open, head: head + litter, ...}` | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (invoked from `src/farmbench/engine/livestock.ts#createLivestockSystem`) | `breeding.daysBred`; `litterAccumulator`; `lastFarrowing*` for swine; `lactationDay` for dairy; `embryoDonorGenetics` cleared at birth; `assertStateInvariants` at tick boundary | `get_herd_status.breeding`; observation `calvingDue` with `dueDay`/`dueYearIndex`/`forecastOnly`; `calving:` alert fires when `daysRemaining <= 14` (enabling tool `get_herd_status`) | source-verified |
| Authority agreement | `breed` writes `item.dueDay/dueYearIndex` from `BREEDING_WINDOWS[species].gestationDays` and marks `forecastOnly: true` | handler `breedLivestock` | — | Both the forecast row and `advanceGestation` read the same `BREEDING_WINDOWS`; caller `gestationDays` is echoed as `ignoredArgs` | — | — | `get_herd_status` response `gestationDays` equals window; observation `calvingDue.forecastOnly` declaration | source-verified |
| Which clock triggers birth | — | — | — | `advanceGestation` (`daysBred` in `HerdState.breeding`) is the sole birth authority; the scheduled `parturition` row has no scheduler caller and never births | Night tick | birth adds head, resets breeding, records births through `recordHerdBirth`/`appendHerdMovement`; detail path `advanceHerdDetail` adds newborn `AnimalState` with `ageDays: 0` | `calvingDue` is forecast only, marked `forecastOnly` | source-verified |
| Gestation loss risk | — | — | — | `gestationLossProbability` = 0.01 baseline + 0.06 thin/overconditioned + 0.04 health<70 + 0.05 disease + THI penalty, capped 0.25; `advanceHerdGestation` draws `uniform('livestock', day, ... 'gestation', herd.id)`; a loss reopens the dam with no head/colostrum and clears the ET stamp | Night | missing birth → no newborn; `breeding:{status:'open',daysBred:0}` | no loss-specific alert; `herd.breeding` returns open; `get_observation` shows open | source-verified |
| Rebreeding | `manage_livestock action=breed` again after calving | only if `herd.daysSinceBirth` is defined | `breedLivestock` → `rebreedingStatus` uses `herd.daysSinceBirth` as the post-calving clock; if undefined the wait check is skipped; if a mature age is present the check passes | — | — | — | rejects `REBREEDING_TOO_SOON` only when `daysSinceBirth` is meaningful; otherwise waits are effectively bypassed | **source-verified (root of F-01)** |
| Year-boundary / due-day rollover | `calvingDue.dueYearIndex` | `breedLivestock` computes `dueOrdinal = year*365 + day + gestation`, normalizes `dueDay` and `dueYearIndex` | — | `advanceGestation` tracks `daysBred`, so year rollover needs no special path; calendar `yearIndex` is in clock | Night | `breeding` persists across year boundary; `state.scheduled` row keeps year index | observation publishes both | source-verified |
| Stale forecast rows | `get_observation.calvingDue` uses `state.scheduled.find(kind==='parturition' && id.startsWith('BREED-<herdId>-'))` | `src/farmbench/engine/observe-views.ts` (around line 6360) | — | No code removes a `forecastOnly` `parturition` row after the birth; a second breeding adds another `BREED-` row; `find` returns the first (oldest) | — | `state.scheduled` grows one row per breeding; no drain path | observation can report a stale due date on the second cycle | source-verified (F-09) |

## Functional gates

| Gate | Result |
|---|---|
| Exposed | yes — `breeding` state is published and the forecast row is exported |
| Reachable | yes — one `breed` produces a due date, one Night per day advances it |
| Executed | yes (source) — Night tick reaches `advanceHerdGestation` for every herd |
| Effective | yes — loss risk and birth both change persisted state |
| Observable and recoverable | partial — due alert at ≤14 days; no notification when the loss occurs; rebreeding wait uses the wrong clock (F-01) |
| Settled and durable | yes — head/birth movement and herd value settle in the same tick; `assertStateInvariants` runs at the tick boundary |
| Repeatable and economical | gestation costs are the `breed` fee only; a second cycle is possible but see F-05 horizon |
