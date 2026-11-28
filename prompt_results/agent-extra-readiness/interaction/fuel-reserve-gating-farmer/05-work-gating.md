# Stage 5 — Work gating

**Status: WORKS (recovery-view gap).** A dry tank stalls the order; the resume read is
thin. *Evidence: source-verified.*

`machinery-system.ts:414-419` returns the machine without progress when `fuelDraw.dry`
(and posts the pause), so a work order cannot run on an empty tank. The capability gate
`machine-capability.ts#machineCapabilityVerdict:252-264` returns `FUEL_EMPTY` with
`fuelTankL`, `reserveL`, `enablingTool:'refuel'`. *source-verified.*

Gap (MEDIUM, narrowed from the stale finding): `tools/registry/scheduler.ts#get_work_order_resume:1112-1130`
now returns `reason` and `decisionCode` (1125) but still no `fuelTankL`/`reserveL`/
`enablingTool:'refuel'`; the agent must query `get_machinery_status` separately.
**Fix:** include the verdict's tank/reserve and enabling tool in the resume result data.
