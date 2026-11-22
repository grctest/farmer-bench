# Stage 6 — Observation

Observation is where the persona's loop mostly fails: losses and hygiene drift are *detected*, but the seasonal risk that should drive pre-positioning is absent, the alerts omit the `requires`/enabling-tool field that would tell the agent what to do, and the predation notices are not mapped to an enabling tool. The agent can see that something happened after the fact; it cannot see the band coming or get an actionable next step.

## What works

- `buildObservation` does include the predation domain: `...predationAlerts(state)` is spread into `allAlerts` alongside ~30 other domain alert sources (`src/farmbench/engine/observe.ts:936-973`, predation at `:960`). Alerts fire for low bedding (`<60`), high pests (`>=5`) and each of the last three kill events (`predation.ts:504-535`). [[lat.md/tools#Observations]]
- `manage_predation action=status` is a working read tool that returns all per-herd seam data plus alert ids (`registry/predation.ts:99-121`), so an agent that calls it can recover the full current predation state.
- `get_herd_status` surfaces care-ledger freshness through `careStatus` (`foundation.ts:246`), so the bedding/clean tasks stamped by `checkBarnHygiene` are observable indirectly, and `get_herd_guide` exposes the static housing predation band (stage 1).
- Notices from the Night settlement (`PREDATION_EVENT`, `FOX_RAID`, `PREDATOR_PROOFED`, `HERD_INFECTION`) are published through the standard notice channel in `buildObservation` (`observe.ts:1001-1018`), with dates and (for some codes) `enablingTool`. [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **No risk band in observation.** `predationAlerts` (`:490-535`) has no branch for `predationRisk`, `PREDATOR_PROFILES`, `peakDay`, `spreadDays`, or control efficacy, and `predationRisk` has no observation caller. The agent gets calendar `season` (`observe.ts:322-333`) but not "fox peaks at day 90, current nightly kill probability 1.8%". (F-01)
- **Predation alerts omit the lever field.** `AlertObservation` defines `requires?: string` as "Reduction or lever that resolves this alert" (`observe.ts:296-305`), but the objects returned by `predationAlerts` contain only `id`, `kind`, `message`, `severity` (`predation.ts:490-531`). By contrast work-order alerts name `activate_work_order` explicitly (`observe.ts:903-917`). The kill/bedding/pest alerts therefore tell the agent nothing about `manage_predation action=hygiene|install`. (F-07)
- **Predation notices have no enabling tool.** `noticeEnablingTool` maps only `AUTOMATION_EXECUTED`, `OVERDUE_ORDER`, `CROP_SETTLEMENT_FAILED`, `MACHINE_BREAKDOWN` and `ELEVATOR_REJECTED` (`observe.ts:2165-2178`); `PREDATION_EVENT`, `FOX_RAID`, `PREDATOR_PROOFED` and `HERD_INFECTION` all fall through to `undefined`.
- **No opportunity points at predation.** The bounded opportunity catalog from `visibleProfitOpportunities` includes `manage_livestock`, `manage_bees`, `schedule_health_programme`, `buy_livestock` etc. but no `manage_predation` entry (`src/farmbench/engine/profit-opportunities.ts`), so a text-only agent's four-item opportunity slice will not discover the protected-herd tech tree. (F-03)
- **No hygiene deadline or recency view.** `lastHygieneDay` is written but unread (stage 4), and `namedDeadlines`/`scheduled` sources do not include a predation/hygiene item, so `get_observation` cannot warn before bedding crosses 60. (F-06)

## How to fix

- Extend `predationAlerts` to return `requires` on every alert (`'manage_predation action=hygiene'`, `'manage_predation action=install controlId=electric_fence'`, `'manage_livestock microclimate predatorProofed=true'`) and add a pre-loss `predator band` alert built from `predationRisk`/`PREDATOR_PROFILES` with `daysToPeak`.
- Add predation cases to `noticeEnablingTool` (`observe.ts:2165-2178`) mapping the four predation-related notice codes to `manage_predation status`/`hygiene`/`install`.
- Add a `predation` block to `Observation` with a per-herd risk/hygiene/controls view, and add a `manage_predation` opportunity to `visibleProfitOpportunities` gated on an existing herd without controls or with overdue hygiene.
- Turn `lastHygieneDay` into a state-backed deadline in `buildObservation` so the alert precedes the bedding threshold.

## Evidence

Source-verified: `observe.ts:296-305,322-333,903-917,936-973,1001-1018,2165-2178`; `predation.ts:490-535`; `registry/predation.ts:99-121`; `foundation.ts:246`; `profit-opportunities.ts` (opportunity tool list). Runtime probe unavailable (environment EIO), see folder README.
