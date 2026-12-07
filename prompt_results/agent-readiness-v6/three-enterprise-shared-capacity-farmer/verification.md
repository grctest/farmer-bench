# Verification - three-enterprise shared-capacity farmer

## What was verified

- One shared, state-derived capacity pool: `capacityResourcesForState` derives crew, machines, trucks, fatigue from state (`scheduler/capacity.ts:326-388`).
- Scheduler arbitrates across enterprises: priority buckets then per-enterprise round-robin (`work-orders.ts:1473-1508`), with a starvation wait (`:1643-1666`) and explicit pause/resume states (`:554-563,806-819`).
- Work orders carry `enterpriseId` (`work-orders.ts:427,608`), surfaced in views (`observe-views.ts:3214`).
- Shared generator fuel is debited once per carried outage night (`power-system.ts:342-381`), with no enterprise key on the posting.

## What was not verified

- No 365-day run, dispatcher probe, `bun test` or check chain (not authorized / not run). Runtime "not re-probed".
- The cooler-specific shared-asset path and the complete NAV bucket basis were not re-derived line by line.
- The exact three-enterprise opening-state activation for a specific enterprise triple was not run.

## Search queries used

- `grep` over `src/farmbench/engine/**/*.ts` for `enterpriseId`.
- `grep` in `scheduler/index.ts` for `priority|rank|sort\(|paused_|resume|capacityResourcesForState`.
- Direct read of `scheduler/capacity.ts` in full.
- `grep` for `GRID_OUTAGE_EVENT_IDS|STORM_OUTAGE_EVENT_IDS|GRID_OUTAGE_DAYS`, `generatorUsable` and related power symbols.

## Evidence summary

| Claim | Class | Anchor |
| --- | --- | --- |
| Single shared capacity pool | source-verified | `capacity.ts:326-388` |
| Enterprise round-robin + starvation guard | source-verified | `work-orders.ts:1473-1508,1643-1666` |
| Shared fuel posted once, no enterprise split | source-verified | `power-system.ts:356-372` |
| enterpriseId defaults to fieldId | source-verified | `work-orders.ts:608` |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
