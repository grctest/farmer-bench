# Milltown Food Bank — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial. Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b051-reaudit (fixed; no public-dispatcher probe authorized)`
- Ruleset: shipped catalog (`neighbours.json`, `community-state.ts` constants, `food-safety`, `events.json`)
- Opening scenario: opening farm finds `neighbour-foodbank` (kind `food_bank`, 3.1 km south, standing 50), donates sound unsellable lots and cash, checks no cash/receivable is minted.
- Horizon: 365-day crop year; second-year paths source-only.
- Evidence: all claims **source-verified** by direct reads of current source; runtime **not re-probed**. Prior reports are committed-artifact/historical only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-01-identity-role-reachability.md` | Fully functional |
| 2 Best/worst conditions and donation assignment | `stage-02-best-worst-conditions-assignment.md` | Partially functional |
| 3 Standing as gating credential / reputation | `stage-03-standing-reputation.md` | Partially functional |
| 4 Scheduling, capacity and intake | `stage-04-scheduling-capacity-intake.md` | Partially functional |
| 5 Task assignment, review, delegation | `stage-05-task-assignment-review-delegation.md` | Partially functional |
| 6 Payroll analogue: no cash, only standing | `stage-06-payroll-analogue-no-cash.md` | Partially functional |
| 7 Safety, food-safety and traceability | `stage-07-safety-traceability.md` | Mostly functional |
| 8 Performance, coaching and autonomy | `stage-08-performance-coaching-autonomy.md` | Partially functional |
| 9 Specific duty: unsellable but sound produce | `stage-09-unsellable-sound-produce.md` | Mostly functional |
| 10 Interaction with sale channels / false-sale guard | `stage-10-sale-channel-separation.md` | Partially functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-invariants-repeatability.md` | Not verifiable (source-only) |
| 13 Donation record durability | `stage-13-donation-record-durability.md` | Partially functional |

## Findings

| ID | Severity | Summary |
|---|---|---|
| FB-01 | High | `trade_with_neighbour` has no kind gate: food bank usable as cash sale outlet |
| FB-02 | Medium | Cash donations bypass published daily intake capacity |
| FB-03 | Low | Donation authority defaults to owner when `actingAs` omitted |
| NB-01 | Medium | Generic trade accepts non-commercial neighbour kinds (same root as FB-01) |
| NB-03 | Low | NAV prices neighbour standing but donated points undisclosed |

All five re-verified present; none fixed. See `findings-and-fixes.md`, `verification.md`.
