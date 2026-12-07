# Stage 1 - Orientation

**Agent goal:** see offer windows and crop bloom stages.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=offers`, `action=inspect_contracts`, `get_field_status` |
| Registration / availability | contracts dispatched in `invokeApiaryTool` (`src/farmbench/tools/livestock/apiary.ts:20`); field status in observability |
| Handler | `manageApiaryContracts` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:222`), `getFieldStatus` |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | none |
| Persisted state / invariants | reads `apiaryContracts` and `cropStand` |
| Observation / alert | offers carry `startDay`, `endDay`, `settlementRisk`, `requiredHives`, `acres`; field status exposes `stage`, `gddAccrued`, `predictedFloweringDay` (`src/farmbench/tools/registry/observability.ts:943`, `:675`) |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/tools/livestock/registry-apiary-contracts.ts:236` |
| Evidence class | source-verified |

## Trace

An agent can list offers, inspect accepted/settled contracts and read each field's crop stage and
GDD progress. `predictedFloweringDay` is explicitly advisory (a planting-day projection at a
calibrated daily GDD, `lat.md/crops.md` "Crop development"), so the agent must compare it with the
live `stage`/`gddAccrued`. The offers payload gives the projected rental window and a risk label
(`crop in bloom`, `projected bloom from <stage>`, `projected window elapsed`, or the calendar
fallbacks).

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: read-only.
- Effective: yes, state-derived.
- Observable/recoverable: yes.
- Settled/durable: n/a.
- Repeatable/economical: free.

**Verdict: fully functional.**
