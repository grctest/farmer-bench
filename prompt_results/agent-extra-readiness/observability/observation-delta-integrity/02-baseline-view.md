# 2. Baseline view — notice/work-order/cash/NAV present

**Verdict: PASS (source-verified + runtime-probed).**

## Contract / docs

`lat.md/tools.md#Observations` — `buildObservation` projects fields, work orders, alerts, notices and NAV into one `Observation`; notice volume is capped and terminal work orders are filtered.

## Evidence

- **source-verified** — `src/farmbench/engine/observe.ts#buildObservation` at lines 2377+; `workOrderCount` at 2550, `noticeCount: state.notices.length` at 2551, `noticesDropped` at 2553, `finance` block at 2560-2570 with `cashCents`, `debtCents`, `operatingLineCents`, `navCents`.
- **runtime-probed** — `seed=1` baseline `get_observation`: `finance = {cashCents:10000000, debtCents:0, operatingLineCents:5000000, navCents:35181000}`, `noticeCount = 0`, `workOrderCount = 0`. All required delta inputs are present.

## What works

The full view carries every field `observationDelta` reads. `navCents` is always populated by `buildObservation` (2567-2569) even though the type marks it optional at 1820.

## What is broken / missing

No baseline defect on the live path. `noticesDropped` is omitted when zero, which is correct; when non-zero it is disclosed on the full view but has no delta counterpart (see stage 5 / OD-03).

## Fix

None for this stage.
