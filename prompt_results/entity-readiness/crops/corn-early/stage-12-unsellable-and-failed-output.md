# Stage 12 - Unsellable and failed output

**Stage question:** When a `corn_early` lot cannot be sold - over the severe-moisture gate, sample grade on mycotoxin, `ip_corn` identity failure, residue hold or elevator refusal - is there a defined fallback (retry, dry, recondition, downgrade, feed, disposal) and a hard stop that never mints cash or double-sells the lot?

**Evidence base:** source-only; no runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | PASS | source-verified | Sale tools, drying, sampling, residue lab, disposal and feed/salvage paths are registered; refusals return specific codes. |
| Reachable | PASS | source-verified | A refused lot stays in inventory and the refusal names an enabling tool. |
| Executed | PASS | source-verified | The refusal matrix and identity gates run before cash moves; `disposeRefusedLot` posts one once-keyed disposal cost. |
| Effective | PASS | source-verified | A condemned lot cannot be laundered through a gift or a caller price; sample grade is enforced at every grain outlet. |
| Observable & recoverable | PASS | source-verified | `ELEVATOR_REJECTED` names `manage_storage`/`dry_batch`; `IDENTITY_GATES_FAILED` names `sample_lot`; disposal names its cost. |
| Settled & durable | PASS | source-verified | Once keys prevent double posting; invariants reject a paid claim without cover. |
| Repeatable & economical | NOT PROBED | - | No failure-path run. |

## Evidence matrix

| Claim | Evidence (file:line / symbol) | Class | Verdict |
|---|---|---|---|
| Severe-moisture refusal shared by outlets | `engine/elevator.ts:456-514` `assertLotSaleable` (corn alias `:482`); `tools/registry/logistics.ts:1437-1455`; `tools/registry/market-channels.ts:739`; `tools/registry/markets-specialty.ts:932`; spot gate `tools/registry/markets-tool-sell-spot.ts:460-507`; Night `engine/market-system.ts:1488-1512` | source-verified | confirmed |
| Mycotoxin suspicion caps grade at sample | `engine/drying.ts:970-1063` `effectiveGradeForLot`; `engine/crop-quality.ts:2637-2674` `settlementGradeCapForLot`; `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50 | source-verified | confirmed |
| `ip_corn` identity gates are enforced before sale | `engine/market-system.ts:1447-1474`; `engine/specialty-contracts.ts:1200-1267` | source-verified | confirmed |
| Failed identity pays commodity less the published discount | `engine/specialty-contracts.ts:361-380` `identityPreservedSettlementCents`; `failedLotPriceCents` | source-verified | confirmed |
| Residue hold/traceability blocks lot consumption | `engine/food-safety.ts#lotConsumptionBlock`, `#residueTestOutcome`; used `tools/registry/markets-tool-sell-spot.ts:413-432` | source-verified | confirmed |
| Pledged lot cannot be sold before lien release | `engine/lender.ts#lienSaleGuard`; `tools/registry/logistics.ts:1448`; `engine/market-system.ts:1425-1435` | source-verified | confirmed |
| Refused lot has a zero-payable disposal fallback with a posted cost | `engine/market-sale-paths.ts:238` `refusedSaleDisposal`; `engine/food-safety.ts:635-715` `disposeRefusedLot`; `LOT_DISPOSAL_COST_CENTS` | source-verified | confirmed |
| Contract fallback factor 0.8 exists | `engine/timing-curves.ts:1111` `CONTRACT_FALLBACK_FACTOR`; `:1102-1108` `contractSettlementMode` | source-verified | confirmed |
| Corn is **not** a contract-discounted crop, so 0.8 does not apply to `corn_early` | `engine/timing-curves.ts:1041-1063` (`CONTRACT_DISCOUNTED_CROPS` excludes corn/corn_early); harvest only records the mode for gated crops (`engine/crop-completion-harvest.ts:1367-1372`) | source-verified | confirmed; 0.8 is reachable for other crops, not this one |
| A rejected lot is not sold twice | inventory consumption `engine/storage-logistics.ts:864` `consumeInventoryQuantity`; sale guards above | source-verified | confirmed |
| Non-RMA status creates no insurance gap | `engine/calibrated-finance.ts:148-160` (RMA profile present); `tools/registry/insurance.ts:230-245` | source-verified | **premise false** (F-03): the hybrid is RMA-profiled, so prevented-planting coverage exists |
| State invariants reject inconsistent lots/claims | `engine/state/invariants.ts#assertStateInvariants`; `engine/state/invariants-insurance.ts#assertInsuranceState` | source-verified | confirmed |

## End-to-end trace

1. **Public tool.** `sell_spot`, `sell_direct`, `settle_elevator`, `manage_storage` (dry/aerate), `sample_lot`, `file_disaster_aid_documents`, `dispose_expired_finished_good` (post-harvest analogue), residue lab.
2. **Schema / availability.** All phase `M/A/E`; a lot and (for elevator) a delivery booking are required.
3. **Handler.** `sell_spot` runs lot holds, the severe-moisture gate, the settlement cap and `settledLotPriceCents`; `settle_elevator` runs `assertLotSaleable`, lien/standing guards and the ticket; specialty tools run identity gates.
4. **Engine mutation.** A refusal returns the original state (no mutation). A sale consumes the lot and posts cash. Disposal posts one `losses`/`cash` entry keyed by lot id and removes the lot.
5. **Scheduler / Night.** The market Night pass re-checks the severe gate and applies storage losses, so a wet lot cannot age its way into a free sale.
6. **Observation.** Refusal data includes code, reason, enabling tool and target moisture.
7. **Ledger / NAV.** A refused lot stays in inventory (NAV may be written down); disposal posts a cost; no path credits cash for a refused lot.
8. **Invariants.** Inventory, lien, insurance and work-order structures are validated at each tick/snapshot.

## Source-verified specifics

- Hard stop exists and is non-minting: `refusedSaleDisposal` always returns `payableCents: 0` and a cost; `disposeRefusedLot` posts the cost once and deletes the lot.
- Reconditioning exists only as drying/aeration; there is no separate "recondition" tool. A wet `corn_early` lot can be dried in a bin/dryer (profile resolved through the alias) and then re-offered.
- `CONTRACT_FALLBACK_FACTOR` is a real settlement input for contract-discounted crops, but corn is not one, so the prompt's expectation that it prices a `corn_early` contract fallback does not hold. That is not a defect: corn has no contract gate to fall back from.
- Insurance: because `corn_early` is in `RMA_CROP_PROFILES`, prevented planting and revenue protection are available; the prompt's non-RMA premise would - if true - create the gap it warns about.

## Gaps

- **F-03 (Medium).** The prompt's non-RMA claim is contradicted by the RMA profile.
- No dedicated `corn_early` feed diversion path was verified beyond the generic refused-lot disposal/feed outlets; this is shared with other grain crops and outside the corn-specific loop.
