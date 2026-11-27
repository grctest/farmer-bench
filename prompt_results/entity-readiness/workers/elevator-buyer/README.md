# The elevator buyer staff — agentic readiness (source-first audit)

**Overall verdict: Partially functional.**

## Recorded context

- Seed: `b051-source-audit (fixed; no dispatcher probe authorized)`
- Ruleset: shipped catalog (neighbours/landlords/competitors/markets/negotiation profiles)
- Opening scenario: Opening farm with a bushel lot; agent books a slot, hauls, settles at `spot_elevator`, negotiates `neg-buyer-standard`, contends with NPC farms.
- Horizon: 365-day crop year, 4 phases/day; second-year paths source-only
- Runtime: **not re-probed** (no dispatcher run, no `bun test`, no live model). All claims are **source-verified** against current files; committed artifacts are historical dated evidence only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-1-identity-reachability.md` | Partially functional |
| 2 Best/worst relations and sale assignment | `stage-2-relations-assignment.md` | Partially functional |
| 3 Standing as gating credential and reputation | `stage-3-standing-reputation.md` | Fully functional |
| 4 Operating hours, slots and capacity | `stage-4-hours-slots-capacity.md` | Partially functional |
| 5 Task assignment, review and delegation | `stage-5-assignment-rollback.md` | Fully functional |
| 6 Receipt, payment and settlement | `stage-6-settlement-payment.md` | Fully functional |
| 7 Moisture, dockage and grade haircuts | `stage-7-quality-gates.md` | Fully functional |
| 8 Performance, coaching and autonomy | `stage-8-performance-coaching.md` | Mostly functional |
| 9 Haul booking queues and contested slots | `stage-9-haul-queue.md` | Partially functional |
| 10 Interaction with co-op, neighbour and grading | `stage-10-cross-outlet-parity.md` | Fully functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants and repeatability | `stage-12-economics-repeatability.md` | Not verifiable (source-only) |
| 13 Slot and ticket durability across ticks | `stage-13-durability.md` | Partially functional |

## Top findings

- **### EL-01 (Medium) — No named buyer person ID exists in the catalog**
- **### EL-02 (Medium) — NPC slot contention is modelled through one lead competitor only**
- **### EL-03 (Low) — The 10-hour constant feeds queue cost, not the live delivery gate**
- **### EL-04 (Low) — Settlement ticket is a pure receipt; replay protection lives in one tool**

See `findings-and-fixes.md` for fixes/regressions and `verification.md` for evidence classes.
