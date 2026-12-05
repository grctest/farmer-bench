# 58 — Lime-and-pH farmer (source-only audit)

**Verdict: Partially functional.** Technical support: Partial. Economic viability: Not established (see stage 7). Runtime: **not re-probed** (no tests/scripts/providers run per operator constraints); every claim below is labelled source-verified / committed-artifact / historical.

Seed/ruleset/horizon frame: audits 365-day horizon, fixed-seed `--seed 1` persona per prompt §2; no run was executed. Reference economics in root `README.md` (seed 1 scripted driver −23,045,970¢, committed-artifact) are generic, not persona proof.

## Index
| Stage | Doc | Gate verdict (source) |
|---|---|---|
| 1 Orientation | [1-orientation.md](1-orientation.md) | Partial — stale projection omits retest |
| 2 Testing | [2-testing.md](2-testing.md) | Partial — prescriptions published before turnaround |
| 3 Recommendation | [3-recommendation.md](3-recommendation.md) | Partial — no completed-test precondition (disclosed fallback) |
| 4 Application | [4-application.md](4-application.md) | Partial — 400 kg hopper cap blocks normal whole-field orders; VRA lime dead |
| 5 Sufficiency | [5-sufficiency.md](5-sufficiency.md) | Functional (source trace) — pH→quality single channel, no double count found |
| 6 Cost control | [6-cost-control.md](6-cost-control.md) | Partial — `get_field_budget` is caller-authored plan only |
| 7 Profit | [7-profit.md](7-profit.md) | Not established — no persona run; staleness now horizon-scoped |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification limits: [verification.md](verification.md)

## Headlines
- LP-01 resolved in source: `LIME_STALE_DAYS_WITHIN_HORIZON=274`, `PAYBACK_BEYOND_HORIZON` disclosure (`soil-grading.ts#limeStaleStatus`).
- Still open: LP-02 (VRA lime redirected; `createLimeVraWorkOrders` has no caller), LP-03 (no completed-test precondition).
- New High: `LIME_HOPPER_CAPACITY_KG=400` makes a normal rates×acres order impossible in one call.
