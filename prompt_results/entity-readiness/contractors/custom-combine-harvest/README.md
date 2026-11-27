# Custom combine harvest contractor — individual-entity audit index

This folder holds one standalone FarmBench readiness audit of the `combine_harvest` custom-hire service. Scope is limited to that one hireable service and the fields, stands, machines, workers, ledger, reputation and scheduler seams it directly depends on. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.

## Bottom line

- **Overall verdict: Partially functional.**
- **Technical support: Partially functional** — the immediate-use path reaches `applyCropWorkOrderCompletion` and settles real grain, cash and reputation, but the advertised 9-week-ahead booking path charges in full while harvesting nothing, and fractional acres can fault the harness.
- **Economic result: Partially functional / not proven profitable** — the 3500¢ base, week-30 peak, 3-week Gaussian and 2.5× ceiling drive the quote math and offered rates cannot buy capacity, but the charged per-acre figure is `ceil(rateCents/10)` (350–875¢, not 3500–8750¢) and a future booking can debit the full locked cost with zero grain delivered. No fixed-seed dispatcher run was executed, so no profitability claim is made.

Evidence classes used throughout: **source-verified** (read from current `src/`), **committed-artifact** (dated doc/README/CHANGELOG statement), **runtime-probed** (none in this audit), **historical** (prior-audit claim, not used for status). Every stage doc says explicitly that runtime behavior was **not re-probed**.

## Audit parameters recorded (not executed)

| Parameter | Value |
|---|---|
| Seed | `1` (fixed; audit parameter, no dispatcher run) |
| Ruleset | `standard` |
| Opening scenario | standard opening state (no custom scenario applied) |
| Horizon | 365 days / 1460 phase ticks, week 30 in March |
| Persona | Owner with no adequate combine, hiring only `combine_harvest` |
| Dispatcher probe | NOT authorized; runtime marked not re-probed |

## Stage documents

| Stage | Topic | Outcome | Findings |
|---|---|---|---|
| [stage-1-identity-and-discovery.md](stage-1-identity-and-discovery.md) | Service ID, catalog constants, 8-week quotes, `contractorSource`, labour gate | Mostly exposed; source label drift | CCH-03, CCH-06, CCH-11 |
| [stage-2-real-effect-vs-record.md](stage-2-real-effect-vs-record.md) | `WO-CONTRACTOR-HARVEST`, maturity gate, real grain | Immediate path real; future path record-only | CCH-01, CCH-04 |
| [stage-3-seasonal-capacity-windows.md](stage-3-seasonal-capacity-windows.md) | Peak week 30, 0.85–1.15 pool, Gaussian share, starvation | Curve live; read tools disagree | CCH-06, CCH-12 |
| [stage-4-booking-lead-time-capacity.md](stage-4-booking-lead-time-capacity.md) | 9-week scan, field/phase gates, integer acres, quote floor | Scan live; integer/quote/acres gates defective | CCH-02, CCH-03, CCH-05 |
| [stage-5-pricing-rate-and-reputation.md](stage-5-pricing-rate-and-reputation.md) | 3500×(1+1.5·share²), 8750 cap, ceil quote, 0.8–1.2 factor | Math correct; charge units and capacity inflation wrong | CCH-03, CCH-06 |
| [stage-6-quality-and-enabling-tools.md](stage-6-quality-and-enabling-tools.md) | Header/settings/moisture/grade, next enabling tool | Quality math live on immediate path only | CCH-04, CCH-10 |
| [stage-7-cancellation-and-failures.md](stage-7-cancellation-and-failures.md) | 25% penalty, −3, guard rejections, `RangeError` | Cancellation correct; expiry evades penalty | CCH-02, CCH-08 |
| [stage-8-field-herd-machine-staff.md](stage-8-field-herd-machine-staff.md) | Real field, header/machine, no double-counted labour | Field scoping correct; owned wear/fuel double-count | CCH-05, CCH-10 |
| [stage-9-settlement-ledger-nav.md](stage-9-settlement-ledger-nav.md) | `contractor_expense`, once-only charge, NAV, +2 honour | Immediate once-only correct; future broken | CCH-01, CCH-07 |
| [stage-10-standing-and-reputation.md](stage-10-standing-and-reputation.md) | +2/−3, capacity readback, observation | Immediate/cancel correct; future honour missing | CCH-06, CCH-07 |
| [stage-11-observation-and-next-tool.md](stage-11-observation-and-next-tool.md) | `buildObservation`, alerts, enabling tools | Partial disclosure | CCH-04, CCH-09, CCH-11 |
| [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Fixed-seed season, invariants, year boundary | Not runtime-proven; cross-year drift | CCH-02, CCH-12 |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — evidence rule compliance, gate coverage, source map and what was explicitly not probed.
