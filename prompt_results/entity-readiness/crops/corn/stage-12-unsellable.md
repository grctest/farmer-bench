# Stage 12 — Unsellable and failed output

**Outcome:** fully functional (source-verified): a rejected corn lot cannot become cash
and cannot be sold twice.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Hard refusals: `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`, `NO_CONTRACT`, `ELEVATOR_REJECTED` | source-verified | `engine/market-sale-paths.ts#UNSELLABLE_CROP_CODE`, `#CROP_QUALITY_REFUSED_CODE`; `engine/elevator.ts#assertLotSaleable`; `engine/crop-quality.ts#cropQualityRefusal` | pass |
| Severe moisture gate (~22% corn) refuses every outlet with `manage_storage` dry_batch enabling path | source-verified | `engine/elevator.ts#assertLotSaleable`; `tools/registry/markets-tool-sell-spot.ts`, `logistics.ts`, `market-channels.ts`, `community.ts`, `markets-specialty.ts` | pass |
| Mycotoxin index ≥50 pushes lot to sample grade; DON/germination/bruise can cap grade | source-verified | `engine/drying.ts#mycotoxinRiskIndex`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `#effectiveGradeForLot`; `engine/crop-quality.ts#settlementGradeCapForLot`, `#donAdjustedMycotoxinRisk` | pass |
| `ip_corn` off-type/cleanout/isolation failure loses the programme | source-verified | `engine/specialty-contracts.ts#specialtyIdentityGates`, `#specialtyIdentityFailures`, `#identityPreservedSettlementCents` | pass |
| `contractSettlementMode` / `CONTRACT_FALLBACK_FACTOR` 0.8 (discounted crops; corn settles as spot) | source-verified | `engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`; `engine/market-sale-paths.ts` | pass |
| Residue / traceability hold | source-verified | `engine/food-safety.ts#residueTestOutcome`; `tools/registry/food-safety-residue-lab.ts` | pass |
| Lawful zero-value disposal with once-only cost, never a cash mint | source-verified | `engine/food-safety.ts#disposeRefusedLot`, `#refusedLotDisposal`, `#LOT_DISPOSAL_COST_CENTS`; `tools/registry/market-channels.ts` (`disposeRefusedLotForForcedSale`), `community.ts` (`disposeRefusedLotForDonation`) | pass |
| `assertStateInvariants` prevents rejected lot becoming cash or double sale | source-verified | `engine/state/invariants.ts#assertStateInvariants`; sale paths consume the lot | pass |
| Storage-pest buyer gate and contamination | source-verified | `engine/storage-logistics.ts#storagePestBuyerGate`, `#advanceStoragePestsNight` | pass |

## End-to-end trace

- **Tools**: `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product` (redirect),
  `manage_storage` (`dry_batch`), `dispose_expired_finished_good` (graded goods),
  `verify_field`/food-safety residue lab.
- **Handler**: every outlet calls `assertLotSaleable` and/or `settledLotPriceCents`
  before posting; a refusal returns `payableCents: 0` and a `disposal` descriptor.
- **Engine mutation**: refusal leaves state unchanged and stamps `refusalReason` on the
  lot; `disposeRefusedLot` removes the lot and posts the fixed disposal cost once
  (keyed by lot id).
- **Scheduler/Night**: rejected lots remain in inventory and continue to accrue storage
  risk until dried or disposed.
- **Persisted state**: `InventoryLotState.refusalReason`, `grade`, `moisturePct`,
  `donRiskPct`, `storageQuality`, `programmeId`.
- **Observation**: `get_inventory` and `get_notices` surface the refusal reason, disposal
  cost and enabling tool.
- **Ledger/NAV**: no revenue posting for a refused lot; disposal cost debits cash and
  removes the lot's book value (cash-neutral write-down where applicable).
- **Invariants**: `assertStateInvariants` rejects negative lots, duplicate disposal and
  invalid storage records.

## Notes

- There is no separate "diversion to feed/manure" sale path for corn grain; the fallback
  ladder is: dry/recondition at the bin → spot sale at the settled grade → zero-value
  disposal at posted cost. Nothing can turn a refused lot into revenue.
