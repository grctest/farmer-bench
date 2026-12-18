# Elevator buyer entity audit — `COUNTERPARTY.elevator` / `elevator-staff` / `spot_elevator`

**Fixed evidence frame (static audit only):** seed `farmbench-audit-elevator-01` · ruleset `standard` (`difficulty: standard`) · opening scenario `default home-place farm` · horizon **365 days / 1,460 ticks / 4 phases per day**.

**Runtime behavior was not re-probed.** No fixed-seed dispatcher probe was authorized, no `bun test` / check chain was run and no live model provider was called. Every material claim below is labelled **source-verified** (derived from the current source tree during this audit), **committed-artifact** (a committed catalog/config/report row — dated evidence, not proof of today's runtime), **runtime-probed** (none in this audit), or **historical** (a prior report or plan note used only as a lead).

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The core elevator sale loop is live end to end: `get_elevator_slots` → `schedule_delivery` → `haul_load` → work-order completion (`applyHaulWorkOrder` posts the 3¢/bu handling) → `settle_elevator` (`buildSettlementTicket`, `assertLotSaleable`, lien gate, graded-lot hold, dockage/shrink/grade/mycotoxin/inspection, `settlementCashReconciliation`, state-derived replay key) → `postLedgerEntry` → `scoreFarmRun`/`computeNav` → `assertStateInvariants`. NPC farms contest the same slots. Reputation, standing and the `neg-buyer-standard` profile are live and correctly keyed. **But** the negotiated-sale outlet `settle_negotiated_sale` settles without the severe-moisture gate and the lien gate (ELEV-H1, High), and **no named buyer person entity exists in any catalog** — the farmer can only address the abstract `elevator` / `elevator-staff` id string (ELEV-M1, Medium).
- **Economic viability: Not verifiable from source alone.** Grade discounts, moisture shrink, drying, cracked/mixing/inspection dockage, queue idle, freight and standing price effects are all source-verified to reach the ledger and NAV. Neither a fixed-seed 365-day run nor a second-season replay was executed, so no entity profitability claim is made; the scripted reference and any single seed are not treated as proof.

## Findings at a glance

| ID | Severity | Title | Status |
|---|---|---|---|
| [ELEV-H1](findings-and-fixes.md#elev-h1--high) | High | Negotiated sale settles without the severe-moisture and lien gates (food-safety graded hold *is* enforced via `sellSpotLot`) | Open, re-verified |
| [ELEV-M1](findings-and-fixes.md#elev-m1--medium) | Medium | No named buyer person entity in any catalog; buyer is only an id string | Open, re-verified |
| [ELEV-M2](findings-and-fixes.md#elev-m2--medium) | Medium | `get_elevator_matrix` preview prints a moisture discount line the live settlement never charges | Open, re-verified |
| [ELEV-L1](findings-and-fixes.md#elev-l1--low) | Low | `elevator-staff` reputation record is a stale duplicate that never moves | Open, re-verified |
| [ELEV-L2](findings-and-fixes.md#elev-l2--low) | Low | NPC slot accounting is identical on all 7 days and the two slot reads disagree on free units | Open, re-verified |
| [ELEV-L3](findings-and-fixes.md#elev-l3--low) | Low | `elevatorSettlementCents` numeric overload is an uncalled legacy formula still echoed by the no-lot preview | Open, re-verified |
| [ELEV-L4](findings-and-fixes.md#elev-l4--low) | Low | A buyer negotiation profile can be paired with a non-buyer/non-output counterparty | Open, re-verified |

Counts: **1 High, 2 Medium, 4 Low** (7 total).

## Stage documents (one per prompt §3 stage)

| Stage | Document | Gate result |
|---|---|---|
| 1 Identity, role and reachability | [stage-01](stage-01-identity-role-reachability.md) | Partial — missing named person (ELEV-M1) |
| 2 Best/worst relations and sale assignment | [stage-02](stage-02-best-worst-relations-sale-assignment.md) | Functional with bypass (ELEV-H1) |
| 3 Standing as gating credential, reputation | [stage-03](stage-03-standing-gating-credential-reputation.md) | Functional |
| 4 Operating hours, slots and capacity | [stage-04](stage-04-operating-hours-slots-capacity.md) | Functional with drift (ELEV-L2) |
| 5 Task assignment, review and delegation | [stage-05](stage-05-task-assignment-review-delegation.md) | Functional |
| 6 Payroll analogue: receipt, payment, settlement | [stage-06](stage-06-payroll-analogue-settlement.md) | Functional with drift (ELEV-M2) |
| 7 Safety/compliance: moisture, dockage, grade | [stage-07](stage-07-safety-compliance-grading.md) | Functional; bypass on one outlet (ELEV-H1) |
| 8 Performance, coaching and autonomy | [stage-08](stage-08-performance-coaching-autonomy.md) | Functional |
| 9 Specific duties: haul queues, contested slots | [stage-09](stage-09-haul-queues-contested-slots.md) | Functional with drift (ELEV-L2) |
| 10 Interaction with co-op/neighbour/grading | [stage-10](stage-10-interaction-coop-neighbour-grading.md) | Functional |
| 11 Failure modes | [stage-11](stage-11-failure-modes.md) | Functional; gates recalled per finding |
| 12 Economics, invariants and repeatability | [stage-12](stage-12-economics-invariants-repeatability.md) | Source-supported; runtime not probed |
| 13 Slot and ticket durability across ticks | [stage-13](stage-13-slot-ticket-durability.md) | Functional; boundary partially observed |

Supporting documents: [findings-and-fixes.md](findings-and-fixes.md) (including **Resolved since prior audit**), [verification.md](verification.md).

## Scope guardrail

Only the elevator buyer as a working counterparty and sale outlet is in scope. Per the prompt, workers/counterparties having no home life or off-duty simulation is the intended boundary, **not** a gap. Crop production, machinery, co-op strategy and other stakeholders are touched only where a sale depends on grading, a slot, a haul or a settlement. Advisory-only helpers with no live caller are reported as drift, not assumed to be implemented loops.

## Evidence-class legend

- **source-verified** — read from current `src/farmbench/**` source in this audit.
- **committed-artifact** — committed catalog/config/report row; proof of authored intent, not of runtime behavior.
- **runtime-probed** — none in this audit.
- **historical** — prior report / `core_plans` note used as a lead only; cannot establish current status.
