# Stage 3: Cutting and curing

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: schedule `mow_forage` then `rake_forage`; verify work-order effects, seeded weather, `advanceForageNight`, rain/moisture/quality changes and blocked/recovery notices.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `manage_forage action=schedule operation=mow_forage` | `registry-work-order-forage.ts:52-122` | source-verified | pass |
| Exposed | `operation=rake_forage` | `registry-work-order-forage.ts:123-209` | source-verified | pass |
| Executed | Night curing | `advanceForageNight` (`forage.ts:680`) called `labor-system.ts:502` | source-verified | pass |
| Effective | seeded weather | `dailyWeather` (`weather.ts`) used `forage.ts:498`, `registry-work-order-forage.ts:268` | source-verified | pass |
| Effective | cut gate | `forageCutBlockReason` (`forage.ts:415`) | source-verified | pass |
| Observable | blocked reason | `registry-work-order-forage.ts:106-121` | source-verified | pass |

## Per-stage trace

- **Tool/schema:** action `schedule` with `operation` in `mow_forage|rake_forage|bale_forage` (`registry-work-order-forage.ts:31`).
- **Registration/availability:** field_work domain, phase `M/A/E`.
- **Handler:** mow checks a conflicting harvest/mow order (`70-89`), resolves acres from the field (`90-98`) and refuses blocked cuts (`99-122`); rake/bale require an existing non-baled windrow and the exact mowed acreage (`124-208`).
- **Engine mutation:** `createOperationWorkOrder` with `effectData.kind='forage_field'` (`215-223`).
- **Scheduler/Night caller:** `advanceForageNight` in `labor-system.ts:502` cures windrows, applies rain and spoilage.
- **Persisted state/invariants:** windrow records under `forage.fields`; `assertForageState` (`invariants-extra.ts:1408`).
- **Observation/alert:** moisture-band reason and cure advice in status (`279-300`).
- **Ledger/NAV:** mow/rake costs post through field operations.
- **Source symbol:** `advanceForageNight` (`forage.ts:680`).
- **Evidence class:** source-verified.

## Result

Cutting and curing are wired to a real Night caller and seeded weather. No defect in the traced scope. Not re-probed at runtime.
