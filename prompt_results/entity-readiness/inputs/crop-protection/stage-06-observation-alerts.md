# Stage 6 — Observation and alerts — `crop protection SKUs`

Spray state is disclosed through `scout_field`, `get_field_status`, spray-stop and withdrawal readouts; no notice-only behavior.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `scout_field` publishes pressure/threshold/advice | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:403-643 |
| `get_field_status` publishes spray/withdrawal readouts | source-verified | PASS | src/farmbench/tools/registry/observability.ts; observe.ts:810,880,898 |
| Spray-stop status tool | source-verified | PASS | src/farmbench/engine/observe.ts:335 (`get_spray_stop_status`) |
| Rejection codes name enabling tools | source-verified | PASS | src/farmbench/tools/registry-work-orders.ts:1580-1589 |

## Full trace

- **Public tool/action + exact schema.** `scout_field` (phase `*`), `get_field_status`, spray-stop reads.
- **Registration/availability.** Provider-visible reads.
- **Handler.** `buildObservation:2170` composes spray/withdrawal views.
- **Engine mutation.** None (reads).
- **Scheduler/Night caller.** Refreshed per tick.
- **Persisted state/invariants.** Reads workOrders/field state.
- **Observation/alert.** Actionable advice and enabling tools disclosed.
- **Ledger/NAV.** `navCents` in observation.
- **Exact source symbols.** `field-work.ts:403-643`; `observe.ts:810,880,898,335`; `observability.ts`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed n/a. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable n/a.

## Stage verdict

**Partially functional** — spray observation source-complete; no runtime probe.
