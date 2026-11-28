# Prairie Growers Co-op representative — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial. Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b051-reaudit (fixed; no public-dispatcher probe authorized)`
- Ruleset: shipped catalog (`neighbours.json`, `markets.json`, `coop`, `negotiation/profiles.json`, `events.json`)
- Opening scenario: opening farm discovers `neighbour-coop` (kind `coop`, 4.2 km north, standing 50) distinct from competitor `npc-prairie`, joins co-op, delivers bushel grain, answers capital calls.
- Horizon: 365-day crop year; second-year paths source-only.
- Evidence: all claims **source-verified** by direct reads of current source; runtime **not re-probed**. Prior reports are committed-artifact/historical only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-01-identity-role-reachability.md` | Fully functional |
| 2 Best/worst relations and channel assignment | `stage-02-relations-channel-assignment.md` | Partially functional |
| 3 Standing as gating credential / buyer standing | `stage-03-standing-gating-buyer-standing.md` | Partially functional |
| 4 Capital calls, schedules and capacity | `stage-04-capital-calls-schedules-capacity.md` | Partially functional |
| 5 Task assignment, review, delegation | `stage-05-task-assignment-review-delegation.md` | Partially functional |
| 6 Payroll analogue: equity and patronage | `stage-06-payroll-analogue-equity-patronage.md` | Mostly functional |
| 7 Safety and delivery gates | `stage-07-safety-delivery-gates.md` | Mostly functional |
| 8 Performance, coaching, autonomy | `stage-08-performance-coaching-autonomy.md` | Partially functional |
| 9 Specific duties: delivery, premium, default | `stage-09-specific-duties.md` | Partially functional |
| 10 Interaction with elevator/buyer/neighbour | `stage-10-elevator-buyer-interaction.md` | Mostly functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-invariants-repeatability.md` | Not verifiable (source-only) |
| 13 Event-driven equity and patronage durability | `stage-13-event-driven-equity-durability.md` | Partially functional |

## Findings

| ID | Severity | Summary |
|---|---|---|
| CR-01 | Medium | Co-op premium gated by buyer band, not published neighbour band |
| CR-02 | Medium | Community authority defaults to owner when `actingAs` omitted |
| NB-01 | Medium | `trade_with_neighbour` has no kind gate (co-op usable as cash outlet) |
| NB-03 | Low | NAV prices neighbour standing but donated points undisclosed |

All four re-verified present; none fixed. See `findings-and-fixes.md`, `verification.md`.
