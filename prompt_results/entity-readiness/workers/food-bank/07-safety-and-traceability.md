# Stage 7 — Safety, food-safety and traceability

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Food-safety and traceability constraints are real gates: a lot with a residue hold, a contamination sample grade or a broken trace record cannot be donated; these constraints are observable before donation; a violated gate produces a specific, non-destructive rejection with a recovery path (regrade, recondition, or hard stop).

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `donate`; read-side `get_food_safety_status` (`w3-read-tools.ts#w3ReadToolEntries`) and `get_community`/`get_reputation` disclose status; `record_chain_audit` / `sample_lot` are the enabling tools returned on refusal.
- **Registration and availability predicate.** `donate` order 87 phase `M/A/E`; safety reads phase `'*'`.
- **Handler.** `donate` line 1467 computes `safetyBlock = lotConsumptionBlock(lot, clock, {seed}) ?? neighbourSaleBlock(state, lot.productId, lot, seed)`; on block returns the gate's `code` with `lotId`, `productId`, `enablingTool` (1471–1481). Product fallback `resolveDonationLot` prefers a lot passing `donationOutletDecision(state, lot)` (`engine/community.ts:303-318`). `disposeRefusedLotForDonation` (`tools/registry/community.ts:226-265`) routes perennial/flower refused lots to paid disposal instead of a standing gift.
- **Engine mutation.** `lotConsumptionBlock` (`food-safety.ts:892-940`) checks `lotGradeHoldQuarantineBlock`, `traceabilityComplete` (with `requireTraceability` default true for `'donation'`) and `residueTestRequired`/`residueTestOutcome` seeded result; `neighbourSaleBlock` (`community.ts:372-440`) adds graded/finished-good/withdrawal gates.
- **Scheduler/Night caller.** None for the gate; Night aging of residue/lot state is handled by existing food-safety systems.
- **Persisted state and invariants.** Lot holds, `residueTestResult`, `quarantined`, `refusalReason`, `UNSOUND_LOT_GRADES = {unsound, spoiled, rotten, unsafe, rejected, condemned, contaminated, cull}` (`food-safety.ts:530-539`); chain audit seam read by `chainAuditReport(state).traceable`.
- **Observation/alert.** Before donation: `get_food_safety_status` publishes holds, residue countdowns, withdrawal; failure codes `UNSOUND_LOT` (`enablingTool: sample_lot` or `dispose_contaminated_eggs`), `RESIDUE_HOLD_ACTIVE` (`get_food_safety_status`), `TRACEABILITY_INCOMPLETE` (`record_chain_audit`), `HONEY_WITHDRAWAL_ACTIVE`, `EXPIRED_PRODUCT` (`dispose_expired_finished_good`).
- **Ledger/NAV settlement.** Rejection returns unchanged state; disposal exit posts the published `LOT_DISPOSAL_COST_CENTS`, never a donation gain.
- **Exact source symbols.** `engine/food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#lotGradeHoldQuarantineBlock`, `#UNSOUND_LOT_GRADES`, `#traceabilityComplete`, `#SharedConsumptionOutlet`; `engine/community.ts#donationOutletDecision`, `#neighbourSaleBlock`, `#resolveDonationLot`; `tools/registry/community.ts#disposeRefusedLotForDonation`, `#donate`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Residue hold blocks donation | source-verified | `lotConsumptionBlock` 916–938 → `RESIDUE_HOLD_ACTIVE` | Confirmed |
| Contamination sample/unsound grade blocks donation | source-verified | `UNSOUND_LOT_GRADES` 530–539; `lotGradeHoldQuarantineBlock` 608–623 including `refusalReason` | Confirmed |
| Broken trace blocks donation | source-verified | `requireTraceability` true for `'donation'` (`sharedOutletLotBlock:992-994`); code `TRACEABILITY_INCOMPLETE` | Confirmed |
| Constraints observable before donation | source-verified | `get_food_safety_status`, `get_community` lot/standing reads | Confirmed |
| Violation non-destructive with recovery tool | source-verified | unchanged `state` on block; specific `enablingTool` per code | Confirmed |

## Findings

None in this stage — the verified-correct safety-gate boundary from the prior audit remains intact.

## Verdict

**Fully functional** at source level. Runtime not re-probed.
