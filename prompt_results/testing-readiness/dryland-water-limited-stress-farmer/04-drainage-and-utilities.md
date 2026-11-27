# 04 — Drainage, infrastructure, and power

**Result: HELD (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/land-water.md#Drainage`, `#Farm utilities`: tile drainage changes waterlogging/trafficability; failed well or pump blocks irrigation; power/generator availability matters.

## Observed implementation

- `src/farmbench/engine/tile-drainage.ts` — present (tile install/outlet behaviour).
- `src/farmbench/engine/infrastructure-assets.ts:735` — `infrastructureBlocksField` cited correctly.
- `src/farmbench/engine/power-system.ts` — present; `src/farmbench/tools/registry/infrastructure.ts` — present.
- `src/farmbench/engine/water-rights.ts:373-388` — `checkIrrigationFeasibility` checks the burst-pipe gate before any accounting, so a failed pipe blocks the call with `enablingTool: 'repair_burst_pipe'`.

## Assessment

All cited modules/symbols are present. No runtime probe of a failed-well or failed-pump scenario was executed.
