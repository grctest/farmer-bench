# The elevator buyer (FarmBench individual-entity audit)

Report for `prompts/plan-prompt/workers-14-elevator-buyer.md`. Re-derived from current source on 2026-12-30 (source-first; prior reports treated as leads only).

## Verdict

**Functional.** All nine audit findings are implemented and verified (see [Implementation status](findings-and-fixes.md#implementation-status-2026-01-01) and [verification.md](verification.md)).

- **Technical support:** functional. `settle_negotiated_sale` now runs the same severe-moisture/bushel-only gate (`ELEVATOR_REJECTED`) and shared lot settlement guard (`lotSettlementGuard`) as `settle_elevator`/`sell_spot`; the buyer contact is a named catalog person (`markets.contacts[]`); the matrix preview no longer prints a moisture discount it never charges; negotiation sessions publish their `profileTerms`; `get_elevator_slots` exposes the `day` filter through its declared schema; `counterpartyKind('spot_elevator')` is `buyer`.
- **Economic result:** not re-probed. No fixed-seed 365-day dispatcher run was executed; no runtime success is claimed. Source-derived arithmetic only.

Evidence classes: `source-verified` for the audit pass; `committed-artifact` where a checked-in test is cited; `test-verified` for the implementation pass (EB-01..EB-21 executed).

### Original audit verdict (retained for the record)

**Partially functional** — the elevator buyer is an end-to-end working sale outlet (slots, booking, haul, grading, settlement ticket, standing, invariants), but one High gate-bypass and several Medium/Low gaps remained.

- **Technical support:** partially functional. The slot/queue, haul, grading and settlement loop is wired and reachable. `settle_negotiated_sale` settles an output lot without the severe-moisture, lien or food-safety/outlet guards the elevator/spot paths enforce (`ELEV-H1`).
- **Economic result:** not re-probed. No fixed-seed 365-day dispatcher run was executed; no runtime success is claimed. Source-derived arithmetic only.

Evidence classes: `source-verified` for all claims in this pass; `committed-artifact` where a checked-in test is cited. No `runtime-probed` claims.

## Slice of the world

- One counterparty: `COUNTERPARTY.elevator` (`'elevator'`) and its staff alias `COUNTERPARTY.elevatorStaff` (`'elevator-staff'`).
- One channel: `spot_elevator` ("Local elevator spot") in `src/farmbench/catalog/data/markets/markets.json`.
- One settlement authority: `buildSettlementTicket`, `elevatorSettlementTicketId`, `persistElevatorSettlement` in `src/farmbench/engine/elevator.ts`.
- One standing authority: `getBuyerStanding`/`recordBuyerSale` in `src/farmbench/engine/buyer-standing.ts`.

## Key findings (full detail in findings-and-fixes.md)

| Id | Severity | Summary |
|---|---|---|
| ELEV-H1 | High | `settle_negotiated_sale` settles an output lot with no severe-moisture, lien, graded-shelf-life or outlet settlement guard |
| ELEV-M1 | Medium | No named buyer person entity exists in any catalog; the buyer is only the `elevator`/`elevator-staff` id string and a synthesized `"<channel> buyer contact"` label |
| ELEV-M2 | Medium | `get_elevator_matrix` prints a `grade_discount` line built from the buyer offer's moisture discount that settlement never charges |
| ELEV-M3 | Medium | `neg-buyer-standard` concession / relationship-weight / reservation-spread terms are not published in any observation |
| ELEV-L1 | Low | `get_elevator_slots` `day`/`dayIndex` handler filter is not in the generated read schema and is rejected by dispatch |
| ELEV-L2 | Low | `counterpartyKind('spot_elevator')` returns `unknown` |
| ELEV-L3 | Low | `buyerDispositionForMoisture` is an alias with no internal caller (live path calls `elevatorMoistureDisposition`) |
| ELEV-L4 | Low | `negotiationToolEntries` has no internal consumer (exported projection only) |
| ELEV-L5 | Low | `buildSettlementTicket`'s `handling_fee` line has no live producer; the 3c/bu fee posts only at haul completion |

## Stage documents

- [stage-01-identity-role-reachability.md](stage-01-identity-role-reachability.md)
- [stage-02-best-worst-relations-sale-assignment.md](stage-02-best-worst-relations-sale-assignment.md)
- [stage-03-standing-gating-credential-reputation.md](stage-03-standing-gating-credential-reputation.md)
- [stage-04-operating-hours-slots-capacity.md](stage-04-operating-hours-slots-capacity.md)
- [stage-05-task-assignment-review-delegation.md](stage-05-task-assignment-review-delegation.md)
- [stage-06-payroll-analogue-settlement.md](stage-06-payroll-analogue-settlement.md)
- [stage-07-safety-compliance-grading.md](stage-07-safety-compliance-grading.md)
- [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md)
- [stage-09-haul-queues-contested-slots.md](stage-09-haul-queues-contested-slots.md)
- [stage-10-interaction-coop-neighbour-grading.md](stage-10-interaction-coop-neighbour-grading.md)
- [stage-11-failure-modes.md](stage-11-failure-modes.md)
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)
- [stage-13-slot-ticket-durability.md](stage-13-slot-ticket-durability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Seed/ruleset/scenario/horizon: not exercised. Declared for reuse: seed `workers-elevator-buyer`, default catalog, opening scenario from `buildStartingState`, crop year 365 days. Recorded only for a future probe.
- Every cited `src/...ts#symbol` was located in the current tree and its callers traced from `TOOL_REGISTRY` through dispatch, handler, engine, ledger/scoring and invariants.
- Only non-test Markdown under `lat.md/`, `README.md` and `CHANGELOG.md` were used for intent.
- No `prior/` or `probes/` subfolders exist under this entity folder and none were created; no source/catalog/config/lat.md changes.
