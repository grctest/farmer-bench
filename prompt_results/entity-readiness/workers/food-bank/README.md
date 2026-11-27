# The Milltown Food Bank — agentic readiness (source-first audit)

**Overall verdict: Partially functional.**

## Recorded context

- Seed: `b051-source-audit (fixed; no dispatcher probe authorized)`
- Ruleset: shipped catalog (neighbours/landlords/competitors/markets/negotiation profiles)
- Opening scenario: Opening farm with a sound but unsellable lot; agent donates to `neighbour-foodbank`, checks no cash is minted and observes standing.
- Horizon: 365-day crop year, 4 phases/day; second-year paths source-only
- Runtime: **not re-probed** (no dispatcher run, no `bun test`, no live model). All claims are **source-verified** against current files; committed artifacts are historical dated evidence only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-01-identity-role-reachability.md` | Fully functional |
| 2 Best/worst conditions and donation assignment | `stage-02-best-worst-conditions-assignment.md` | Partially functional |
| 3 Standing as gating credential and reputation | `stage-03-standing-reputation.md` | Fully functional |
| 4 Scheduling, capacity and intake limits | `stage-04-scheduling-capacity-intake.md` | Partially functional |
| 5 Task assignment, review and delegation | `stage-05-task-assignment-review-delegation.md` | Partially functional |
| 6 No cash, only standing | `stage-06-payroll-analogue-no-cash.md` | Fully functional (product branch) |
| 7 Food safety and traceability | `stage-07-safety-traceability.md` | Fully functional |
| 8 Performance, coaching and autonomy | `stage-08-performance-coaching-autonomy.md` | Mostly functional |
| 9 Unsellable but sound produce | `stage-09-unsellable-sound-produce.md` | Fully functional |
| 10 Interaction with sale channels and false-sale guard | `stage-10-sale-channel-separation.md` | Partially functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants and repeatability | `stage-12-economics-invariants-repeatability.md` | Not verifiable (source-only) |
| 13 Donation record durability across ticks | `stage-13-donation-record-durability.md` | Mostly functional (source-only) |

## Top findings

- **### FB-01 (High) — `trade_with_neighbour` has no kind gate: the food bank can be a cash sale outlet**
- **### FB-02 (Medium) — Cash donations bypass the published intake capacity**
- **### FB-03 (Low) — Donation authority defaults to owner when `actingAs` is omitted**
- **### NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds**
- **### NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure**

See `findings-and-fixes.md` for fixes/regressions and `verification.md` for evidence classes.
