# Stage 9-11: observation, failure modes, profit and repeatability

## Stage 9 - Observation and alerts

**Verdict: pass.**

| Surface | Verdict | Evidence |
|---|---|---|
| Scouting observation | pass | `scout_field` persists a bounded entry with pressure and treatment (`field-work.ts:884-936`). **source-verified** |
| Head-rot alert | pass | For dry bean/sunflower with `infectionPressure >= 0.3`, `sclerotiniaDiseasePressure` drives a `crop:head_rot:*` alert naming `spray_field` (`observe-alerts.ts:1256-1276`). **source-verified** |
| Spray-window deadline | pass | `cropSprayWindowAlert` uses the dry-bean rule, flowering day and pressure, publishing start/deadline and `enablingTool` (`pests.ts:1294-1355`; `observe-alerts.ts:1277-1299`). **source-verified** |
| `buildObservation` exposes pressure | pass | Stand telemetry surfaces `infectionPressure`/`leafWetnessHours` (`observe-views.ts:2419-2424`). **source-verified** |

## Stage 10 - Failure modes and recovery

**Verdict: specific, non-destructive codes verified; not runtime-probed.**

| Failure | Code / path | Evidence |
|---|---|---|
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:422-442`) | **source-verified** |
| Below threshold | `BELOW_ACTION_THRESHOLD` (`field-work-resistance.ts:196-218`) | **source-verified** |
| No fresh scout | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` (`field-work-resistance.ts:165-194`) | **source-verified** |
| Extreme resistance | `RESISTANCE_LIMIT` (`field-work-resistance.ts:256-268`) | **source-verified** |
| Label/PHI/REI/buffer | `LABEL_VIOLATION` (`registry-work-orders.ts:2036-2084`) | **source-verified** |
| Insufficient inventory | `QUEUED` / `INSUFFICIENT_INVENTORY` (`registry-work-orders.ts:1998-2012`) | **source-verified** |
| Insufficient cash | Not produced by `spray_field`; product purchase is separate. | **source-verified** |

Each rejection returns the unchanged `state`.

## Stage 11 - Profit, invariants and repeatability

**Verdict: not verifiable (runtime); loss side is coherent.**

- Resistance and the sticky infection pressure persist across a season; a
  second dry-bean season starts from a fresh stand (telemetry is stand-scoped)
  but the pressure field is not decayed within a season.
- `assertStateInvariants` guards state; no runtime run was executed to prove
  year-boundary survival.
- Economic reconciliation: the loss and grade are settled, but the 3,200¢
  control cost is not charged from state, so a full cost/benefit reconciliation
  cannot be made from source alone. One seed cannot establish profitability.
- Runtime behavior (365-day terminal state, invariant survival) was **not
  re-probed**.
