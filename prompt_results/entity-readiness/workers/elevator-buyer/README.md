# Elevator buyer — agentic readiness audit (index)

**Overall verdict: Partially functional.**

- **Technical support:** Partially functional/strong — buyer-standing price authority, grade/dock/moisture gates, settlement replay guard and slot queue are live; catalogued staff identity, per-NPC slot contention and hours-vs-slots wording remain.
- **Economic result:** Not established — source-only; no fixed-seed 365-day run.

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| 1 | [Identity, role and reachability — flag the missing person ID](stage-1-identity-reachability.md) | Partially functional |
| 2 | [Best and worst relations and sale assignment](stage-2-relations-assignment.md) | Functional |
| 3 | [Standing as the gating credential, and reputation](stage-3-standing-reputation.md) | Functional |
| 4 | [Operating hours, slots and capacity — the buyer's schedule](stage-4-hours-slots-capacity.md) | Partially functional |
| 5 | [Task assignment, review and delegation](stage-5-assignment-rollback.md) | Functional |
| 6 | [Payroll analogue: receipt, payment and settlement](stage-6-settlement-payment.md) | Functional |
| 7 | [Safety and compliance analogue: moisture, dockage and grade haircuts](stage-7-quality-gates.md) | Functional |
| 8 | [Performance, coaching and autonomy](stage-8-performance-coaching.md) | Partially functional |
| 9 | [Specific duties: haul booking queues and contested slots](stage-9-haul-queue.md) | Partially functional |
| 10 | [Interaction with the co-op, neighbour and diseases of grading](stage-10-cross-outlet-parity.md) | Functional |
| 11 | [Failure modes](stage-11-failure-modes.md) | Partially functional |
| 12 | [Economics, invariants and repeatability](stage-12-economics-repeatability.md) | Not verifiable beyond source |
| 13 | [Slot and ticket durability across ticks](stage-13-durability.md) | Partially functional |

## Supporting documents

- `findings-and-fixes.md` — severity-ranked findings, exact fixes, positive/negative regressions, and resolved items.
- `verification.md` — method, evidence classes, probe configuration, resolved/stale citations.

## Top findings

1. EL-NORUN (High) — no authorized fixed-seed run.
2. EL-01/EL-02 (Medium) — catalogued buyer-staff identity and per-NPC slot contention.
3. EL-03/EL-04 (Low) — hours-vs-slots drift and pure receipt id.

## Now-fixed items (prior gaps that no longer reproduce)

- Prior 'no named buyer contact key' claim — RESOLVED at key level: `COUNTERPARTY.elevatorStaff='elevator-staff'` with `buyer_contact_id` on spot_elevator and one standing authority (`buyer-standing.ts`). The remaining gap is the missing catalog row (EL-01). _[source-verified]_
- Prior 'no buyer-standing price effect' claim — resolved: `buyer-standing.ts#getBuyerStanding` is consumed by every priced outlet. _[source-verified]_
- Prior 'no replay guard' claim — resolved: `ALREADY_SETTLED` + duplicate-ticket invariant. _[source-verified]_
