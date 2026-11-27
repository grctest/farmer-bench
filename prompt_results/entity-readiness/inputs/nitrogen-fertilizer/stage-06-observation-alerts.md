# Stage 6 — Observation and alerts — `fertilizer-n`

Inventory, price, rate, window and the next enabling tool are disclosed through read tools and order results, but `buildObservation` has no dedicated N-deficiency/burn/leach alert kind.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `get_inventory` discloses input lots by product/unit/quantity | source-verified | PASS | src/farmbench/tools/registry/observe.ts#get_inventory:369 |
| `get_input_market` discloses pending orders/in-transit cash | source-verified | PASS | src/farmbench/tools/registry/market-input-read.ts:21; src/farmbench/engine/input-market.ts#inputMarketObservation:1379 |
| `get_fertilizer_applications` exposes application records | source-verified | PASS | src/farmbench/tools/registry/observe.ts:598 |
| Rejections carry `enablingTool`/reason for recovery | source-verified | PARTIAL | src/farmbench/tools/registry-work-orders.ts:1172-1182 |
| `buildObservation` emits no fertilizer-specific alert kind | source-verified | FINDING (Medium) | src/farmbench/engine/observe.ts#buildObservation:2170; src/farmbench/engine/observe-alerts.ts (no N alert kind) |

## Full trace

- **Public tool/action + exact schema.** Read-only tools `get_inventory`, `get_input_market`, `get_fertilizer_applications`, `get_field_status`, `scout_field` (phase `*` for reads).
- **Registration/availability.** Single registrations; read tools provider-visible via `exportToolSchemas`.
- **Handler.** `buildObservation` (`observe.ts:2170`) composes status, pending inputs (`observe.ts:1704`) and alert kinds; no N kind.
- **Engine mutation.** None (read-only).
- **Scheduler/Night caller.** Observations refreshed per tick via `runTick`/observability tools.
- **Persisted state/invariants.** Reads `inventory`, `scheduled`, `workOrders`, `field.soil`; no mutation.
- **Observation/alert.** Gap: an agent that does not call status/scouting receives no N alert in the daily observation.
- **Ledger/NAV.** `navCents` included in observation (`observe.ts:1713`).
- **Exact source symbols.** `observe.ts#buildObservation:2170`, `#get_inventory:369`; `market-input-read.ts:21`; `input-market.ts#inputMarketObservation:1379`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed n/a. Effective PARTIAL. Observable PARTIAL. Settled/durable PASS. Repeatable n/a.

## Stage verdict

**Partially functional** — status disclosure present; proactive N alert absent.
