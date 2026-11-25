# Maintenance-shop farmer — agent readiness v6

## Overall verdict

**Partially functional.** The shop is a real uptime-and-value loop in current source: part orders, repair jobs, service scheduling, grounding and value quotes all mutate state and settle cash. Residual gaps are observability (boolean-only due truth, no enabling tool), default-ruleset visibility of upkeep debt, a fixed bay cap and stale resale after event damage. Economic viability is **not verifiable** without a runtime run.

- Technical support: Partial — maintenance is live but partly blind in the default ruleset.
- Economic result: Not verifiable — no fixed-seed run executed; committed artifacts show seed 1 unprofitable and no shop band.

## Scope

One narrow strategy: a preventive-maintenance manager ordering parts, scheduling service and running priced repair jobs through a throughput-limited shop over 365 days. Out of scope: machine trading, custom-work sales, crop work planning, marketing, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior v4 material used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Parts | Partially functional | [stage-2-parts.md](stage-2-parts.md) |
| 3 Scheduling | Partially functional | [stage-3-scheduling.md](stage-3-scheduling.md) |
| 4 Repair jobs | Partially functional | [stage-4-repair-jobs.md](stage-4-repair-jobs.md) |
| 5 Breakdown avoidance | Partially functional | [stage-5-breakdown-avoidance.md](stage-5-breakdown-avoidance.md) |
| 6 Value effects | Partially functional | [stage-6-value-effects.md](stage-6-value-effects.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **MSH-05 (Medium):** `maintenanceDue` in `src/farmbench/engine/shop.ts:204,214` reports only a boolean `overdue`, and `shopAlerts` (:371-395) carries no enabling tool.
- **MSH-06 (Medium):** `get_upkeep` (`src/farmbench/tools/registry/finance.ts:540`) and `machineryLedgerDebtPoints` (`src/farmbench/engine/machinery-system.ts:949-950`) are `realism_v1`-gated, hiding upkeep debt in standard runs.
- **MSH-08 (Low):** `DEFAULT_SHOP_BAY_HOURS = 16` (`src/farmbench/engine/shop.ts:35`) has no setter.
- **MSH-12 (Low):** event damage writes `condition:0` (`src/farmbench/engine/events.ts:506`) without resale recompute while scoring reads raw `resaleValueCents` (`src/farmbench/engine/scoring.ts:458`).

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
