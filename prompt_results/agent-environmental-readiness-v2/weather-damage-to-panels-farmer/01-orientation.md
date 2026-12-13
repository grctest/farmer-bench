# Stage 1 - Orientation

Question: can the agent see panel and structure condition, storm damage and the extreme outlook before an event lands?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **Per-structure status.** `get_structure_status` (`src/farmbench/tools/registry/infrastructure.ts:448-478`, phase `*`) returns for every structure: `id`, `name`, `condition`, `capacity`, `capacityUnit`, `resaleValueCents`, `capacityFactor` (the energy derate), `stormDamagePct`, `floodProtected`, `cause` and `enablingTool`. For an energy installation the structure id is the site id and the name is `<technology> energy installation` (`src/farmbench/engine/diversified-enterprises.ts:752-765`).
- **Enterprise status.** `get_enterprise_status.energySiteStatus` (`src/farmbench/tools/registry/diversification.ts:476-507`) publishes per-site `condition`, `conditionFactor`, `capacityKw`, `performanceRatio`, `contractedFloorShare`, `gridExportShare`, `settlementDueDay` and `lastSettledYearIndex`, so the agent can see the panel state and its role in settlement together.
- **Extreme outlook.** `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts:102-176`) lists each calibrated extreme with trigger basis, annual probability and severity-band midpoints, optionally the declared trigger (`includeDeclaredTrigger`).
- **Event history.** `get_events` (order at `src/farmbench/tools/registry/events.ts:49`) and `get_events_summary` (`:369`) report triggered events, and storm-damage alerts name `repair_structure` (`src/farmbench/engine/observe-alerts.ts:3841`).
- **Repair target is named.** The status payload's `enablingTool` is `repair_structure` and the alert mapping is the same.

## What is broken or missing

1. **No exposure information.** The status shows condition but not which storm hit, what severity, or whether the structure was in the hail swath - because the swath is never computed for structures (see [03-hail-swath.md](03-hail-swath.md), WD-01).
2. **No mapping from structure to energy site in the structure status.** `get_structure_status` returns the structure record only; the agent must cross-reference `get_enterprise_status` to learn that `ENERGY-...` is a solar site, its acres and technology (WD-07).
3. **The advertised repair path is undersold.** The description says "damaged structures use repair_structure", but that tool requires a completed loader construct work order bound to the structure (`src/farmbench/tools/registry/machinery-repair.ts:500-560`, see [06-nav-haircut.md](06-nav-haircut.md)); the status does not say so (WD-04).
4. **No forecast of structure-hitting weather.** The extreme outlook is annual probabilities and bands; the weather forecast publishes solar/temperature/wind bands but no hail or storm outlook tied to structures.

## Fixes

- Add `fieldId`, `technology` (for energy structures) and `linkedSiteId` to the `get_structure_status` rows, and the last damaging event id/severity (already persisted as `cause`/`stormDamagePct`).
- Publish the repair precondition chain in the status row (`requires: ['completed construct work order', 'loader']`) or expose a quote tool that returns cost and blockers.
- Add the hail swath intensity for the structure's field to the status row once WD-01 is fixed.
