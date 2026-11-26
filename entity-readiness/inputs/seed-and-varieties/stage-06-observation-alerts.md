# Stage 6 — Observation and alerts — `seed-* / variety ids`

Seed shortage, variety availability and price are disclosed through read tools and alerts; population bands and variety lists are published by read-only tools.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `inputMarketObservation` emits `SEED_INVENTORY_SHORTAGE` alerts with enabling tool | source-verified | PASS | src/farmbench/engine/input-market.ts#inputMarketObservation:1379-1410 |
| Variety lists exposed by observability/info tools | source-verified | PASS | src/farmbench/tools/registry/observability.ts:1445; info-economy.ts:728 |
| Population band exposed by `w3-read-tools` | source-verified | PASS | src/farmbench/tools/registry/w3-read-tools.ts:97,380 |
| `rankVarieties` advisory output exposed by observe tool | source-verified | PASS | src/farmbench/tools/registry/observe.ts:1396 |

## Full trace

- **Public tool/action + exact schema.** `get_input_market`, `get_inventory`, variety/population read tools (phase `*`).
- **Registration/availability.** Provider-visible reads.
- **Handler.** `buildObservation:2170` composes alerts; shortage alerts from `inputMarketObservation`.
- **Engine mutation.** None.
- **Scheduler/Night caller.** Refreshed per tick.
- **Persisted state/invariants.** Reads inventory/workOrders/stand.
- **Observation/alert.** Shortage alerts name `order_input` as enabling tool.
- **Ledger/NAV.** `navCents` in observation.
- **Exact source symbols.** `input-market.ts#inputMarketObservation:1379`; `observability.ts:1445`; `w3-read-tools.ts:97,380`; `observe.ts:1396`.
- **Evidence class.** Source-verified; runtime not probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed n/a. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable n/a.

## Stage verdict

**Partially functional** — seed observation source-complete; no runtime probe.
