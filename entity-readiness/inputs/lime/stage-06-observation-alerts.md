# Stage 6 — Observation and alerts — `lime`

Lime has the strongest input observation coverage: `limeStaleStatus` is wired into both alerts and status tools, disclosing staleness, payback-beyond-horizon and incorporation state.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `limeStaleStatus` imported and used in alert building | source-verified | PASS | src/farmbench/engine/observe-alerts.ts:101, :1806 |
| `limeStaleStatus` in observability/status tool | source-verified | PASS | src/farmbench/tools/registry/observe.ts:53, :1036 |
| `limeStatus` published in observation views | source-verified | PASS | src/farmbench/engine/observe-views.ts:1766-1768 |
| `PAYBACK_BEYOND_HORIZON` disclosure for 3-season rule | source-verified | PASS | src/farmbench/engine/soil-grading.ts:347-380 |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (phase `*`), daily `observe`, `get_input_market`, `get_inventory`.
- **Registration/availability.** Read tools provider-visible.
- **Handler.** `buildObservation:2170` composes lime alerts from `limeStaleStatus`.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Refreshed per tick.
- **Persisted state/invariants.** Reads `field.lime`, clock.
- **Observation/alert.** Lime staleness/incorporation disclosed proactively.
- **Ledger/NAV.** `navCents` in observation.
- **Exact source symbols.** `observe-alerts.ts:1806`; `observe.ts:1036`; `soil-grading.ts#limeStaleStatus:347`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed n/a. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable n/a.

## Stage verdict

**Partially functional** — lime observation is source-complete; no runtime probe.
