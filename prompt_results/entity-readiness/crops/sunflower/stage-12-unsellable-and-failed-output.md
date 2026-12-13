# Stage 12 - Unsellable and failed output

**Verdict: Partially functional.** Refusals, sample grade, identity-gate failure, contract fallback and zero-pay disposal are all real and cannot mint cash. One High finding: `sell_spot` enforces the 15% severe-moisture gate on the pound oilseed lot, but the specialty, direct and elevator outlets and the Night close skip it, and no drying path exists (SUF-01, SUF-02).

## Claim under test

A sunflower lot can fail the 15% severe-moisture gate, draw sample grade on mycotoxin/sprout suspicion, lose its specialty oil contract on off-type or cleanout failure, or be rejected at the elevator. The benchmark must define the fallback: spot at a grade haircut, a contract fallback when no buyer is signed, drying/reconditioning if a path exists, diversion to crush/feed or manure, and a hard stop rather than a cash mint. `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR = 0.8`, `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue/traceability holds and `assertStateInvariants` must prevent a rejected lot from becoming cash or being sold twice.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| 15% severe-moisture rejection | Enforced at spot only | `sell_spot` converts the lb lot to bushel-equivalents and rejects above 15% (`markets-tool-sell-spot.ts:474-518`); `elevator.ts#assertLotSaleable` returns `null` when `lot.unit !== 'bu'` (specialty/direct/elevator), `settledLotPriceCents` is never given `severeMoisturePct` for sunflower, and `market-system.ts:1634` requires `unit === 'bu'` at Night (SUF-01) | source-verified |
| Wet price still reduced | Partial | Harvest stamps `high moisture` above the 10% ideal ceiling, priced at 12% by `GRADE_DISCOUNTS`; no per-point dock at spot | source-verified |
| Sample grade on mycotoxin | Live | `drying.ts#effectiveGradeForLot` -> `mycotoxinRiskIndex` >= 50 -> `sample`, at every outlet; DON-adjustment via `crop-quality.ts#donAdjustedMycotoxinRisk` | source-verified |
| Sample grade on sprout | Live | `sprout_damaged`/`US No. 3` from `sproutDamagePctForHarvest`; worst-grade fold at harvest | source-verified |
| Specialty identity failure | Live | `markets-specialty.ts` returns `IDENTITY_GATES_FAILED` with `settlementCents: 0`, the lot retained, enabling tool `sample_lot`; gates come from a persisted record, caller labels are echoed | source-verified |
| Elevator rejection path | Live | `assertLotSaleable` (bu lots), `buyerStandingBlock`, `storagePestBuyerGate`, `NOT_AT_ELEVATOR` with enabling tool | source-verified |
| Spot grade-haircut fallback | Live | `settledLotPriceCents` grade ladder; a refused lot pays zero with a posted disposal instead | source-verified |
| Contract fallback 0.8 | Live | `timing-curves.ts#contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR`; sunflower is in `CONTRACT_DISCOUNTED_CROPS`; folded into harvest `contractFactor` and published by `get_field_status.contractSettlement` | source-verified |
| Drying / reconditioning | **Unavailable** | `dry_batch` refuses lb lots (SUF-02, stage 11) | source-verified |
| Crush diversion | Live | `oil_crush` direct channel accepts `sunflower` in pounds at +4% (catalog) | source-verified |
| Hard stop pays no cash | Live | `market-sale-paths.ts#refusedSaleDisposal` zero payable with an integer-cent disposal; shared by donation, feed, salvage, insurance and collateral reads | source-verified |
| Residue / traceability holds | Live | `lotGradeHoldQuarantineBlock`, `lotConsumptionBlock`, `residueTestRequired` at sale outlets | source-verified |
| No double sale | Live | `consumeInventoryQuantity` on settlement plus crop-share/haul reserved quantities; inventory id uniqueness and non-negative quantities in `assertStateInvariants` | source-verified |
| Pollination-failed crop mints no phantom inventory | Live | `pollinationFactor` is bounded 0.925-1.075, never zero; the lot quantity is the harvested yield regardless | source-verified |

## Finding

**SUF-01 (High) - the 15% severe-moisture gate is skipped at specialty, direct and elevator outlets for pound-denominated oilseed lots.** `sell_spot` handles sunflower correctly (bushel-equivalent conversion, shrink, drying fee, severe rejection), but the gate exists in three other places, each of which excludes sunflower by unit: `elevator.ts#assertLotSaleable` (returns null for non-bu), `settledLotPriceCents` (requires a `severeMoisturePct` input that `lotQualityPricingInputs` never provides), and the Night elevator moisture check (`lot.unit !== 'bu'`). A sunflower lot at 30% moisture can therefore be sold through direct/specialty/elevator with only the flat `high moisture` grade haircut, and the `settlementGradeCapForLot` fail-closed cap is also bushel-only. Because on-farm drying is unavailable (SUF-02), the correct fallback (dry before sale) cannot be expressed either. Exact fix in `findings-and-fixes.md`.

## Trace

- Spot: `sell_spot` -> `sellSpotLot` -> `spotQuoteForLot` -> `settledLotPriceCents` (grade, quality, refusal) -> ledger.
- Elevator: `settle_elevator` -> `assertLotSaleable` -> `effectiveGradeForLot` -> `settledLotPriceCents` -> `buildSettlementTicket` -> ledger.
- Specialty: `sell_specialty` -> identity gates -> settlement/refusal.
- Storage failure: Night grade ageing -> `sample`; `get_inventory` / `manage_storage status` expose lot grade and risk.
- Invariants: `state/invariants.ts#assertStateInvariants` (inventory ids unique, non-negative quantities, cash = ledger, bounded storage records).
