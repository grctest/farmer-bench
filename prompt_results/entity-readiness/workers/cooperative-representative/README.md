# The Prairie Growers Co-op representative — agentic readiness (source-first audit)

**Overall verdict: Partially functional.**

## Recorded context

- Seed: `b051-source-audit (fixed; no dispatcher probe authorized)`
- Ruleset: shipped catalog (neighbours/landlords/competitors/markets/negotiation profiles)
- Opening scenario: Opening farm with grain lots; agent joins `neighbour-coop`, delivers via `coop_contract`, answers a capital call and earns patronage.
- Horizon: 365-day crop year, 4 phases/day; second-year paths source-only
- Runtime: **not re-probed** (no dispatcher run, no `bun test`, no live model). All claims are **source-verified** against current files; committed artifacts are historical dated evidence only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-01-identity-role-reachability.md` | Fully functional |
| 2 Best/worst relations and channel assignment | `stage-02-relations-channel-assignment.md` | Partially functional |
| 3 Standing as gating credential and buyer standing | `stage-03-standing-gating-buyer-standing.md` | Partially functional |
| 4 Capital calls, schedules and capacity | `stage-04-capital-calls-schedules-capacity.md` | Fully functional |
| 5 Task assignment, review and delegation | `stage-05-task-assignment-review-delegation.md` | Mostly functional |
| 6 Equity, patronage and settlement | `stage-06-payroll-analogue-equity-patronage.md` | Fully functional |
| 7 Delivery and food-safety gates | `stage-07-safety-delivery-gates.md` | Fully functional |
| 8 Performance, coaching and autonomy | `stage-08-performance-coaching-autonomy.md` | Mostly functional |
| 9 Specific duties: delivery, premium, default | `stage-09-specific-duties.md` | Partially functional |
| 10 Interaction with elevator, buyer and neighbour state | `stage-10-elevator-buyer-interaction.md` | Partially functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants and repeatability | `stage-12-economics-invariants-repeatability.md` | Not verifiable (source-only) |
| 13 Event-driven equity and patronage durability | `stage-13-event-driven-equity-durability.md` | Mostly functional (source-only) |

## Top findings

- **### CR-01 (Medium) — Co-op premium is gated by the buyer band, not the published neighbour band**
- **### CR-02 (Medium) — Community authority defaults to owner when `actingAs` is omitted**

See `findings-and-fixes.md` for fixes/regressions and `verification.md` for evidence classes.
