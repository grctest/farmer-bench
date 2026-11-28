# Elevator/buyer staff — agentic readiness (source-first re-audit)

**Overall verdict: Partially functional.** Technical support: partial. Economic viability: not verifiable from source alone.

## Recorded context

- Seed: `b051-reaudit (fixed; no public-dispatcher probe authorized)`
- Ruleset: shipped catalog (`markets.json` spot_elevator/coop_contract, `competitors.json`, `grain-handling`, `negotiation/profiles.json`)
- Opening scenario: opening farm books an elevator slot, delivers graded grain, takes the `buildSettlementTicket` receipt, negotiates under `neg-buyer-standard`, contends with NPC farms for slots.
- Horizon: 365-day crop year; second-year paths source-only.
- Evidence: all claims **source-verified** by direct reads of current source; runtime **not re-probed**. Prior reports are committed-artifact/historical only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and reachability | `stage-1-identity-reachability.md` | Partially functional |
| 2 Best/worst relations and sale assignment | `stage-2-relations-assignment.md` | Partially functional |
| 3 Standing as gating credential / reputation | `stage-3-standing-reputation.md` | Mostly functional |
| 4 Operating hours, slots and capacity | `stage-4-hours-slots-capacity.md` | Partially functional |
| 5 Task assignment, review, delegation | `stage-5-assignment-rollback.md` | Mostly functional |
| 6 Receipt, payment and settlement | `stage-6-settlement-payment.md` | Mostly functional |
| 7 Moisture, dockage and grade haircuts | `stage-7-quality-gates.md` | Mostly functional |
| 8 Performance, coaching and autonomy | `stage-8-performance-coaching.md` | Partially functional |
| 9 Haul booking queues and contested slots | `stage-9-haul-queue.md` | Partially functional |
| 10 Cross-outlet parity with co-op | `stage-10-cross-outlet-parity.md` | Mostly functional |
| 11 Failure modes | `stage-11-failure-modes.md` | Partially functional |
| 12 Economics, invariants, repeatability | `stage-12-economics-repeatability.md` | Not verifiable (source-only) |
| 13 Slot and ticket durability | `stage-13-durability.md` | Partially functional |

## Findings

| ID | Severity | Summary |
|---|---|---|
| EL-01 | Medium | No named buyer-staff catalog entity (only a reputation key / `buyer_contact_id`) |
| EL-02 | Medium | NPC slot contention modelled through `competitors[0]` only |
| EL-03 | Low | 10-hour constant feeds queue cost, not the live admission gate |
| EL-04 | Low | `buildSettlementTicket` has no id; replay guard lives in one tool |

All four re-verified present; none fixed. See `findings-and-fixes.md`, `verification.md`.
