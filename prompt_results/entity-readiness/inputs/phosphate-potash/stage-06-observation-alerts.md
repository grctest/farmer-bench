# Stage 6 — Observation and alerts — `fertilizer-p2o5 / fertilizer-k2o`

Inventory, price, rate and window are disclosed via read tools; there is no dedicated P/K sufficiency/runoff alert in the daily observation.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `get_inventory`/`get_input_market`/`get_fertilizer_applications` live | source-verified | PASS | src/farmbench/tools/registry/observe.ts:369, :598; market-input-read.ts:21 |
| Runoff readout in observation/observability | source-verified | PASS | src/farmbench/engine/observe-views.ts:1734; src/farmbench/tools/registry/observability.ts:2124 |
| No dedicated P/K alert kind in `buildObservation` | source-verified | FINDING (Medium) | src/farmbench/engine/observe.ts#buildObservation:2170; observe-alerts.ts |

## Full trace

- **Public tool/action + exact schema.** Read-only `get_inventory`, `get_input_market`, `get_fertilizer_applications`, `get_field_status` (phase `*`).
- **Registration/availability.** Single provider-visible registrations.
- **Handler.** `buildObservation:2170` composes status + alert kinds; no P/K kind.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Refreshed per tick.
- **Persisted state/invariants.** Reads inventory/scheduled/soil; no mutation.
- **Observation/alert.** Gap: no proactive P/K alert; status tools required.
- **Ledger/NAV.** `navCents` in observation.
- **Exact source symbols.** `observe.ts:2170,369,598`; `observe-views.ts:1734`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed PASS. Reachable PASS. Executed n/a. Effective PARTIAL. Observable PARTIAL. Settled/durable PASS. Repeatable n/a.

## Stage verdict

**Partially functional** — status disclosure present; proactive alert absent.
