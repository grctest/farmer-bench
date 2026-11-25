# Dairy-cull and replacement farmer — agent readiness v6

## Overall verdict

**Partially functional.** Cull quotes, replacement purchases, arrival standstill, sale gates and multiple cull outlets reach real state and cash. The turnover strategy is weakened by caller-controlled processor capacity/weight gates, caller-declared purchase age and breeding state, an unwired herd-scale capacity helper and advisory-only replacement pressure. Economic viability is **not verifiable** from source alone.

- Technical support: Partial — buy/cull/settle loop is wired; several gates trust caller values.
- Economic result: Not verifiable — no fixed-seed 365-day run executed; committed artifacts carry no turnover band.

## Scope

One narrow strategy: culling on value, sourcing replacements honestly, respecting housing caps and arrival standstills, and routing culls to the best-paying outlet over 365 days. Out of scope: mate selection, ration formulation, health programmes and dairy processing (prompt section 5).

## Method and evidence

Read `prompts/72-dairy-cull-replacement-farmer.md` in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas/fallbacks → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior reports used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Cull signals | Partially functional | [stage-2-cull-signals.md](stage-2-cull-signals.md) |
| 3 Replacement sourcing | Partially functional | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) |
| 4 Arrival discipline | Partially functional | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5 Cull outlets | Partially functional | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) |
| 6 Rate pressure | Partially functional | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DC-01 (High):** `manage_livestock action=processor_delivery` accepts caller `dailyCapacityHead`, `minWeightKg` and `maxWeightKg`, unlike `send_to_processing` which derives them from constants/catalog (`src/farmbench/tools/livestock/registry-livestock-depth.ts:521-557`).
- **DC-02 (High):** `buyLivestock` trusts caller `ageDays` and `daysBred`, so bought calves can be declared mature or already near term without a catalog basis (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1114-1136`).
- **DC-03 (Medium):** `processorDailyCapacity`/`processorCapacityGate` have no live callers.
- **DC-04 (Medium):** replacement pressure is published only by a read tool and never drives a production action.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
