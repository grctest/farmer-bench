# Stage 2 — Shared capacity

**Verdict:** Fully functional. Hands, machines, trucks and the owner-capacity factor come from one farm-wide state derivation, so a second enterprise's work order really competes with the first.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| One crew/machine/truck pool | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:193` | source-verified | pass |
| Crew from payroll, fleet from state | `capacity.ts:198-238` (`crew: 1 + employed`, serviceable fleet) | source-verified | pass |
| Owner factor state-derived | `capacity.ts:235-237` (`ownerCapacityMultiplier(state.extendedSystems?.ownerInjury)`) | source-verified | pass |
| Daylight/phase gate shared | `capacity.ts#phaseCapacity:282`; `src/farmbench/engine/work-windows.ts#workWindowGate:209` | source-verified | pass |
| Scheduler consumes one budget | `src/farmbench/engine/scheduler/index.ts:621,693-708` | source-verified | pass |

## Complete trace

- **Exposed:** `capacityResourcesForState` is the single published derivation used by reporting and dispatch.
- **Reachable:** called by `runScheduler` (`index.ts:621`), dispatcher (`dispatcher.ts:439,1491`), herd-work and observe views.
- **Executed:** `availableSlots = min(machines - bound machines, crew slots - bound operators)`; exhausted slots queue the order.
- **Effective:** buying kit or hiring crew raises the same slots all three enterprises draw from; grounded fleet binds zero.
- **Observable/recoverable:** `observe-views` publishes `phaseCapacity(...).fieldHours` and `capacityResources` with enabling tools.
- **Settled/durable:** no per-enterprise phantom slot floor exists; state persistence preserves the pool.
- **Repeatable/economical:** recomputed each tick from current state.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: F105-01 open — one farm-level pool, no `enterpriseId` attribution. Current symbols: `capacityResourcesForState`, `generatorBurnForNight`, `ancillaryIncomeCents`, `computeNav`. Historical stage analysis above is retained.
