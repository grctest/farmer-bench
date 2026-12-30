# 12. Unsellable and failed output

## Scope

13% severe-moisture rejection, sample grade on mycotoxin/sprout, specialty-oil identity failure, contract fallback, `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR=0.8`, diversion to feed, residue/traceability holds, `assertStateInvariants`, no double-sale, and no phantom inventory after a failed crop.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Severe moisture | every sale outlet | `E` | `elevator.ts#assertLotSaleable` → `reject` above 13%, `enablingTool: manage_storage`, `action: dry_batch` | `lot.moisturePct`; refusal | no cash; lot retained | source-verified |
| Mycotoxin | every outlet | automatic | `drying.ts#mycotoxinRiskIndex`; ≥50 → `sample` in `effectiveGradeForLot` | lot risk; `sampleGradeSuspected` | sample-grade cash | source-verified |
| Identity failure | `settle_specialty_contract` | `M/A/E` | `specialty-contracts.ts#specialtyIdentityGates`; failed identity → `IDENTITY_GATES_FAILED` without diversion | `lot.specialtyIdentity`; no cash | no premium, lot retained | source-verified |
| Feed diversion | `settle_specialty_contract` `diversion:'feed'` | `M/A/E` | `markets-specialty.ts` canola branch; `failedLotPriceCents` (1,050 − 40) | lot consumed; `grade:'feed'` | cash at failed-lot price; caller price ignored | source-verified |
| Contract fallback | harvest settlement | automatic | `timing-curves.ts#contractSettlementMode` and `CONTRACT_FALLBACK_FACTOR=0.8`; **canola not in `CONTRACT_DISCOUNTED_CROPS`** | no fallback for canola | full `1.0` | source-verified (CAN-A08) |
| Residue / PHI | `harvest_field` | `*` | harvest PHI check downgrades to sample grade and logs violation | `harvestReport.phiViolated` | sample grade | source-verified |
| No double sale | `sell_spot` / `settle_elevator` | `E` | lot quantity decremented; deterministic haul receipt id `L-<order.id>-ELEV` idempotency | `inventory` quantity; `hauls` | single cash post | source-verified |
| Invariants | `tick.ts#runTick` | every tick | `assertStateInvariants` (inventory, ledger, lots) | state invariant verdict | prevents duplicate/corrupt cash | source-verified |
| Failed stand | harvest/agronomy gates | automatic | `crop-kill-gates.ts` sets `stage:'failed'`; no harvest lot; failed work orders do not mint | `stand.stage` | no phantom inventory | source-verified |
| Contract fallback publish | `get_field_status` | observation | `CONTRACT_DISCOUNTED_CROPS.has('canola')` false → no block | no fallback field | n/a | source-verified |

## Trace

A canola lot above 13% moisture is refused at every grain outlet with `manage_storage`/`dry_batch` as the enabling path; the lot is not consumed and no cash is posted. A high mycotoxin index forces `sample` grade at sale through `effectiveGradeForLot`. The `canola_oil` programme refuses a lot with failed identity (`IDENTITY_GATES_FAILED`) and retains the lot; an explicit `diversion:'feed'` consumes it at `failedLotPriceCents` (1,050 − 40) while ignoring caller price. `CONTRACT_FALLBACK_FACTOR` is 0.8 but canola is not in the discounted set (CAN-A08). Failed stands settle as `stage:'failed'` and mint no lot, and `assertStateInvariants` plus deterministic haul receipt ids prevent double cash.

## Findings

- CAN-A08 (Low): canola lacks the 0.8 unsigned contract fallback.
- CAN-A01 (High): the disease/mycotoxin route from the field is incomplete for canola.
- CAN-A03 (Medium): a damp lot's heating risk lacks a pre-loss alert, increasing the chance of an unsellable sample-grade lot.

## Verdict

**Partially functional.** Refusal gates, identity failure, feed diversion, import/invariant protections and non-minting of failed stands are source-wired; the contract fallback is missing. No runtime probe.
