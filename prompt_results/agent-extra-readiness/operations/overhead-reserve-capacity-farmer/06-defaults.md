# 06 — Defaults

## Question
Are `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?

## Documented intent
`lat.md/scheduler.md:37`: `DEFAULT_CAPACITY_RESOURCES` (crew 2, machines 1, trucks 1) is a floor/fallback, never a phantom slot.

## Source-verified trace
`src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES:66-70`; `#capacityResourcesForState:194-241` derives `crew = 1 + employed hands`, machines from the serviceable fleet (excluding yard-only `construct` implements), and trucks strictly from serviceable `grain_truck*` units. Live callers: `scheduler/index.ts:1854`, `registry/scheduler.ts:183`, `dispatcher.ts:389/1418`.

## Runtime probe
**runtime-probed:** `--seed 1` → `crew:1` (not baseline 2), `machines:10` (not 1), `trucks:1` — live state overrode the baseline.

## Verdict
**WORKS** — probe confirms state-derived values.

## Fix
None.

**Evidence:** source-verified (`capacity.ts#DEFAULT_CAPACITY_RESOURCES`, `#capacityResourcesForState`) + runtime-probed.
