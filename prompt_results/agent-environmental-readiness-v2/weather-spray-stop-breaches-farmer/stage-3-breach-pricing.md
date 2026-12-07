# Stage 3 — Breach pricing

Is there a real financial penalty for working through a stop? `priceSprayStopBreach`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | reached from spray settlement |
| Reachable | Yes | `crop-operations.ts:1175` |
| Executed | Yes | runs on every completed spray |
| Effective | Yes | posts ledger debit + violation + complaint |
| Observable | Yes | `SPRAY_STOP_BREACH` notice, `SPRAY-STOP-BREACH-<order>` id |
| Settled | Yes | cash credited, `crop_protection` debited |
| Repeatable | Yes | deterministic, once-keyed notice |

## Trace

- Tool/schema: no direct tool; invoked by the spray work-order completion.
- Registration/availability: inside `applySprayWorkOrder` in `src/farmbench/engine/crop-operations.ts`.
- Handler/engine mutation: `priceSprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts:287`) computes weather (or takes a supplied one), calls `sprayStopBreach`, and on breach calls `recordViolation({kind:'spray_drift'})` then `applySprayDriftComplaints` (`:320`, `:324`). The completion site then adds `stopPenaltyCents = stopCostHours × SPRAY_STOP_HOURLY_COST_CENTS` (`src/farmbench/engine/crop-operations.ts:1185`) and posts a balanced `crop_protection`/`cash` entry (`:1217`).
- Scheduler/Night caller: spray completion is driven by the scheduler; `recordSprayStopBreachViolations` later folds the notice into the inspection lottery (`src/farmbench/engine/compliance.ts:882`, called at `:322`).
- Persisted state/invariants: violation entry on extended compliance state; notice once-keyed by `NOTICE-SPRAY-STOP-BREACH-${order.id}`.
- Observation/alert: `SPRAY_STOP_BREACH` notice with reasons (`src/farmbench/engine/crop-operations.ts:1199`).
- Ledger/NAV: debit `crop_protection`, credit `cash`; finance cash updated (`:1217`).
- Source symbols: `src/farmbench/engine/spray-ticket-terms.ts:287`; `src/farmbench/engine/crop-operations.ts:1175`, `:1185`, `:1217`; `src/farmbench/engine/compliance.ts:882`.
- Evidence class: `source-verified`.

## Notes

The penalty is binary: any breach (wind or rain) charges the same `SPRAY_STOP_COST_HOURS` (2) rebook hours, independent of how far the cutoff was exceeded or how long the pass ran past it. That is a real cost but a coarse one (Low). The standing debit comes from the drift complaint routed in `applySprayDriftComplaints`, so the economic consequence is breach → complaint → standing → terms, not a direct fine table.
