# Maintenance-shop farmer — agent readiness v6

## Overall verdict

**Partially functional.** The shop loop is real: parts ordering, preventive scheduling, repair jobs, wear/breakdown rolls and a live Night service caller all reach persisted state and ledger. Two economically material gaps remain: event damage writes `condition: 0` without recomputing resale (NAV keeps the pre-damage basis), and upkeep debt is exposed only under `realism_v1`. Several prompt-cited symbols are stale. Economic viability is **not verifiable**.

- Technical support: Partial — core shop mechanics are wired; discovery and NAV consistency have gaps.
- Economic result: Not verifiable — no runtime probe; no shop-specific counterfactual lane.

## Scope

Preventive-maintenance manager ordering parts, scheduling service and running priced repair jobs through a throughput-limited shop over 365 days. Out of scope: machine trading, custom-work sales, crop planning, marketing (prompt section 5).

## Method and evidence

Read the prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source; traced registry → schemas → dispatcher → handlers → engine → scheduler/Night → observation → ledger/scoring → invariants. Dated reports in this folder preserved finding IDs only. **No tests, check chain, CLI run, dispatcher probe or live provider was executed**; runtime behavior is **not re-probed**.

Recorded context (not probed): seed example `1`; rulesets `standard` and `realism_v1` reported separately; default opening scenario; horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none in this audit).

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
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Parts | Fully functional (technical) | [stage-2-parts.md](stage-2-parts.md) |
| 3 Scheduling | Partially functional | [stage-3-scheduling.md](stage-3-scheduling.md) |
| 4 Repair jobs | Partially functional | [stage-4-repair-jobs.md](stage-4-repair-jobs.md) |
| 5 Breakdown avoidance | Partially functional | [stage-5-breakdown-avoidance.md](stage-5-breakdown-avoidance.md) |
| 6 Value effects | Partially functional | [stage-6-value-effects.md](stage-6-value-effects.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **MSH-12 (Medium):** event damage sets `condition: 0` without `withRecomputedResale`; scoring reads raw `resaleValueCents`, so NAV keeps pre-damage value (`src/farmbench/engine/events.ts:507`; `src/farmbench/engine/scoring.ts`).
- **MSH-06 (Medium):** `get_upkeep` hides debt ledger and vs-clean comparison unless `rulesetId === 'realism_v1'` (`src/farmbench/tools/registry/finance.ts:668-715`).
- **MSH-13 (Low, documentation):** prompt cites `repairQuoteCents`, `applyMachineOdometer`, `applyMachineLayUp` as current symbols; they are absent. `MACHINE_LAY_UP_NOTICE` now lives at `src/farmbench/engine/machinery-system.ts:1458`.
- **MSH-08 (Low):** `DEFAULT_SHOP_BAY_HOURS = 16` is a fixed constant with no upgrade seam (`src/farmbench/engine/shop.ts:35`).
- **MSH-10 (High, design):** no shop-specific counterfactual lane; see stage 7.

## Closed since the dated prior report (source-verified)

- MSH-05 (partial): `maintenanceDue` now returns `hoursUntilService` and `dueInHours` alongside `overdue` (`src/farmbench/engine/shop.ts:196-214`), so a service countdown is exposed. `shopAlerts` still emits events without `enablingTool`.
- Breakdown helpers are live: `breakdownHazard` (`machinery.ts:266`), `rollBreakdown` (:340), `machineGrounded` (:578).

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
