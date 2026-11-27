# 06 — Defaults

## Question
Are `DEFAULT_CAPACITY_RESOURCES` only a baseline overridden by live state?

## Documented intent
Docs: defaults (crew 2, machines 1, trucks 1) are a floor/fallback, never a phantom slot.

## Source-verified trace
`capacity.ts#DEFAULT_CAPACITY_RESOURCES`:66-70; `capacityResourcesForState`:194-241 derives `crew = 1 + employed`, `machines = max(base.machines, serviceable.length)`, `trucks = serviceableTrucks` (no floor). Live callers: `scheduler/index.ts`:1854, `registry/scheduler.ts`:183, `dispatcher.ts`:389/1418.

## Runtime probe
Runtime-probed (`--seed 1`): reported `crew=1` (not default 2), `machines=10` (not 1), `trucks=1` — live state overrode the baseline.

## Verdict
**WORKS** — probe confirms state-derived values.

## Finding and fix
No defect.

**Fix:**
