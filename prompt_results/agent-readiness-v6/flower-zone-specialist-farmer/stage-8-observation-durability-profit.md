# Stage 8 — Observation, durability and profit

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `buildZoneAlerts`, ledger/NAV settlement, invariants after Night and a year boundary; reconcile per-zone labour and revenue, repeat a cycle, keep technical support separate from economic viability.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `get_zone_alerts`; `get_observation` | source-verified |
| Reachable | Yes | `buildZoneAlerts` (`src/farmbench/engine/zone-observability.ts:544`) is consumed by the observation builder | source-verified |
| Executed | Yes | alert emitted per zone with flower lots (`zone-observability.ts:608-641`) | source-verified |
| Effective | Partially | `cutCount` is inventory-lot count, not the persisted cut counter (FZ-03) | source-verified |
| Observable/recoverable | Yes | `FLOWER_CUT_STATUS` carries grade, vase life and enabling tool `get_zone_detail` (`zone-observability.ts:516-519`) | source-verified |
| Settled/durable | Yes | ledger/NAV via `postLedgerEntry` (`ledger.ts:147`), `scoreFarmRun` (`scoring.ts:1028`), `detailedNavSync` (`nav.ts:78`), invariants (`state/invariants.ts:117`) | source-verified |
| Repeatable/economical | Not established | no runtime probe; seed 42 run not executed | historical |

## Stage trace

- Tool/action: `get_zone_alerts`, `get_observation`, sale tools.
- Handler: `buildZoneAlerts` → `buildObservation`.
- Engine mutation: read-only alerts; Night advances flower quality (`advanceFlowerQuality`) and storage decay (`crop-quality.ts:1227-1316`).
- Scheduler/Night caller: Night quality advance in the agronomy/market Night passes.
- Persisted state/invariants: zone stands, lots, `flowerQuality` snapshots.
- Observation/alert: `FLOWER_CUT_STATUS`.
- Ledger/NAV: per-cut revenue and labour; growing-stand value multiplies by remaining cuts (`src/farmbench/engine/crop-valuation.ts:62-69`).

## Findings

- **FZ-01 (Medium):** `zoneStandPlanterParity` (`src/farmbench/engine/crop-zones.ts:575`) has no live caller anywhere under `src/farmbench`. It is an exported helper only, so it does not enforce planter parity at runtime. This is the still-open ZO-04 lead, confirmed at its current owner.
- **FZ-04 (Low):** the prompt/README lead that zone tools are `realism_v1`-gated under a `standard` control is stale. `RulesetId` is now `'realism_v1'` only (`src/farmbench/engine/state/advanced-systems-state.ts:15`), `README.md:14` is the Requirements heading, and `resolveRunConfig` always writes `rulesetId: 'realism_v1'` (`src/farmbench/engine/run-config.ts:241`). There is no current `standard` ruleset to gate against.

## Economic result

Technical support is partial; economic viability is **not established**. A single 365-day seed-42 run was not executed (no dispatcher probe authorized), and the published reference year is explicitly unprofitable on seeds 1–3, so it cannot demonstrate this persona's profitability either way.

**Result: partially functional.**
