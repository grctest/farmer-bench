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

## Enhancement pass

Re-verified against current source only (no runtime, no bash; file reads/greps only).

- F105-01 - confirmed: `advancePowerNight` posts `utilities`/`cash` at `power-system.ts:356-372` without an enterprise key; `enterpriseId` exists at `work-orders.ts:427` and is set at `:608`. Medium stands.
- F105-L1 - confirmed: default `input.enterpriseId ?? input.fieldId` at `work-orders.ts:608`; the round-robin key reads the same fallback at `:1489`. Low stands.
- NEW-01 - generator fuel double charge: `refuel_generator` prices and posts the delivered litres (`infrastructure.ts:730,744-756`) and adds them to `generatorFuelL` (`:769,777`); `advancePowerNight` burns the same litres and posts the delivered price again (`power-system.ts:353-372`, burn-down `:377-380`). The dryer automation shows the correct pattern (persisted tank checked before one charge, `automation-effects.ts:501-539`).
- Stage-1 correction: `dailyLaborCycle` is at `labor-system.ts:133`; the Night domain chain cited at `:500-517` is inside `runNightDomainPasses` (`:487-525`).

Grep/read queries used in this pass:
- `enterpriseId`, `STARVATION_WAIT_TICKS`, `selectNextQueuedOrder|status: 'reserved'|status: 'active'`, `construct` in `src/farmbench/engine/scheduler`
- `refuel_generator|fuelDeliveryCostCents|generatorFuelL` across `src/farmbench`
- `dailyLaborCycle` in `labor-system.ts`
- Direct reads of `power-system.ts:120-220,320-410`, `infrastructure.ts:690-800`, `fuel-pricing.ts`, `work-orders.ts:400-480,540-660,1440-1520,1630-1720`, `scheduler/index.ts:230-320,1100-1220`

Evidence-class summary: all re-checked claims are source-verified; runtime-probed remains absent.
