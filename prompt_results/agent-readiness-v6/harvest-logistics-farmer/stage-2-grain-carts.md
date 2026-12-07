# Stage 2 — Grain carts

`manage_harvest action=cart` (`M/A/E`) with `orderId`, `cartId`,
`cartCapacityBu`.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | cart branch `src/farmbench/tools/registry/harvest-logistics.ts:35-52` |
| Reachable | Pass | source-verified | requires an existing order id (`NOT_FOUND` otherwise) |
| Executed | Pass | source-verified | `assignGrainCart` `src/farmbench/engine/harvest-logistics.ts:80-114` persists a record |
| Effective | **Fail** | source-verified | `starvationRisk` is only read by `harvestLogisticsAlerts` `harvest-logistics.ts:227-241`; no scheduler/throughput/yield caller (repo-wide grep) |
| Observable | Pass | source-verified | medium alert above 0.5, surfaced at `observe-views.ts:3423` |
| Settled/durable | Pass | source-verified | bounded by `MAX_CART_ASSIGNMENTS = 12`; invariant `src/farmbench/engine/state/invariants-extra.ts:982-983` |
| Repeatable | Partial | source-verified | duplicates allowed for one order |

## Trace

- Tool/schema: `cartCapacityBu` read with `numberArg(input, 'cartCapacityBu', 250)`
  (`harvest-logistics.ts:38`) — caller-authored, not tied to a machine.
- Handler → engine: `assignGrainCart`.
- Engine mutation: appends `CartAssignment` with `starvationRisk =
  clamp(1 − cartCapacityBu/900, 0, 1)` (`harvest-logistics.ts:95-105`).
- Scheduler/Night caller: **none**.
- Persisted state/invariants: bounded array, risk 0..1.
- Observation/alert: alert only.
- Ledger/NAV: none (`costCents: 0`).
- Source symbols: `src/farmbench/engine/harvest-logistics.ts#assignGrainCart`,
  `src/farmbench/engine/harvest-logistics.ts#CART_CAPACITY_BU`.

Stage verdict: **partially functional** — the record and alert work, but
starvation never changes throughput or yield (H1), capacity is caller-authored
and duplicate assignments are allowed (M1).
