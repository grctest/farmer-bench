# 7. Bound path — seed deducted exactly once

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/scheduler.md#Capacity` — crop-work tools bind a runnable machine/operator or queue work rather than charging a `proposed` order that never runs.

## Evidence

- **source-verified** — `src/farmbench/tools/registry-work-order-planting.ts:1245-1284` (whole-field) and `:1545-1574` (zoned) gate inventory consumption and cash posting on `isBoundWorkOrder`; `src/farmbench/tools/registry-work-order-activation.ts:1135-1149` commits an `OK` active order only after binding.
- **source-verified** — `src/farmbench/engine/scheduler/index.ts` dispatches queued work only when resources and qualification gates pass.

## What works

Seed is deducted at activation/binding, not at creation or queueing; the scheduler owns later progress.

## What is broken / missing

No double-charge path found on the bound branch.

## Fix

None for this stage.
