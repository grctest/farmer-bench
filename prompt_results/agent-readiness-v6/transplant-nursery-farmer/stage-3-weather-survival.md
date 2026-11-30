# Stage 3 — Weather survival

**Verdict:** Not functional for this persona. `transplantWeatherFactor` only scales the ≤2.5% `establishmentBonusPct`; no batch health exists, so a frost-killed plug still establishes a full-value crop (F102-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Weather factor | `src/farmbench/engine/transplants.ts#transplantWeatherFactor:198-203` returns 0.9/0.95/1 | source-verified | pass (helper) |
| Only bonus scaled | `transplants.ts:235-242` multiplies `establishmentBonusPct * 100 * factor` into `field.transplantBonusPct` | source-verified | **F102-01** |
| No health field | `TransplantBatchState:70-79` has no health field | source-verified | **F102-01** |
| Stand population consumers | `crop-completion.ts#planterPopulationFactor:787`/`#yieldPopulationFactor:864` never read transplant health | source-verified | **F102-01** |

## Complete trace

- **Exposed / reachable / executed:** raising/planting handlers live; weather consulted at `useTransplantBatch` time only.
- **Effective:** a frost day reduces the bonus from at most 2.5% to 2.25% (0.9 × 2.5%); stand population and quality unaffected. A weather-killed plug becomes a full-value crop, contrary to the persona's core mechanic (F102-01).
- **Observable/recoverable:** bonus observable through field status; no failed-stand or reduced-health notice emitted.
- **Settled/durable:** no health persisted; invariants cannot constrain it.
- **Repeatable/economical:** second cycle repeats bonus-only effect; lost-batch risk unpriced (F102-01).
- **Finding link:** F102-01.

## Renewal (current source)

Renewed 2026-11-30: F102-01 open — no persisted health field; weather factor only scales a ≤2.5% bonus. Current symbols: `createPlantingWorkOrder`, `transplantWeatherFactor`, `TransplantBatchState` (no health field), `transplantAlerts`. Historical stage analysis above is retained.
