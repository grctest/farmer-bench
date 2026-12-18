# Gate 8 — Valued and refused correctly

**Verdict: Partially functional.**

The reachable cash outlets all funnel a lot through the same state-derived grade and price authority (`effectiveGradeForLot` → `settledLotPriceCents`), and caller price/grade labels are ignored or echoed. Two gaps remain: the `coop_contract` and `settle_elevator` outlets accept only `bu` lots, so whole-field `lb` dry-bean lots can never reach them; and `lot.refusalReason`, the persisted refusal weaker outlets are supposed to honour, is never written because `#withPersistedRefusalReason` has no caller.

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct` (food hub / CSA), `deliver_to_coop`, `haul_load` + `schedule_delivery` + `settle_elevator`, `donate`, collateral pledge through finance tools. |
| Registration/availability predicate | `availableToolsForState`; `deliver_to_coop` needs co-op membership; `settle_elevator` needs a hauled lot and a same-day booking; `haul_load`/`deliver_to_coop`/`settle_elevator` require `lot.unit === 'bu'`. |
| Handler | `sellSpotToolEntries`, `marketChannelsToolEntries`, `deliverToCoop`, `settleElevator`, `donate`. |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`. |
| Scheduler/Night caller | n/a (sale is interactive); delivery windows settle at Night. |
| Persisted state | Lot consumption, `elevator.settlements`, `directSales`, `coop.deliveredBushels`, cash and marketing ledger. |
| Observation/alert | Spot quote / channel quote readouts; `get_elevator_matrix`. |
| Recovery action | Dry/aerate before sale; sign a buyer contract; deliver later. |
| Buyer/disposal gate | See the parity table. |
| Ledger/NAV settlement | `postLedgerEntry` per sale; NAV reads remaining lots through `src/farmbench/engine/scoring.ts#computeNav`. |
| Evidence class | source-verified. |

## Outlet parity

| Outlet | Tool | Lot-unit acceptance | Grade authority | Refusal authority | Caller price ignored? |
|---|---|---|---|---|---|
| `spot_elevator` (spot) | `sell_spot` | any saleable unit incl. `lb` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` → `#settlementGradeCapForLot` + `#effectiveGradeForLot` | `#cropQualityRefusal` through `settledLotPriceCents` | yes (`ignoredArgs`) |
| `spot_elevator` (ticket) | `settle_elevator` | `bu` only | `#effectiveGradeForLot` + bin-mixing grade + inspection reveal | severe-moisture gate only for bushel lots, plus `settledLotPriceCents` | yes |
| `coop_contract` | `deliver_to_coop` | `bu` only (`VALIDATION_ERROR` for `lb`) | `#spotQuoteForLot` → `settledLotPriceCents` | severe-moisture gate 22 % + price refusal | yes (`ignoredArgs`) |
| `food_hub` | `sell_direct` (channel `food_hub`) | any unit; capacity counted in the channel unit | `#directSaleEffectiveGrade` → `#effectiveGradeForLot` | `settledLotPriceCents` | yes |
| `direct_csa` | `sell_direct` (channel `direct_csa`) | same | same | same | yes |
| Donation | `donate` | any sound lot | `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` | persisted hold/unsound/refusal only | yes |
| Collateral | finance pledge | any lot | `src/farmbench/engine/lender.ts#collateralOutletLotDecision` → `#lotGradeHoldQuarantineBlock` | persisted hold/unsound/refusal only | yes |

## Anti-laundering checks

| Attempt | Result | Proof |
|---|---|---|
| Relabel the lot with a caller grade | Ignored/echoed; persisted grade wins | `lotQualityPricingInputs` reads only lot fields; `ignoredArgs` echoes caller price keys |
| Sell at another buyer | The same `settledLotPriceCents` is recomputed from the same lot | Outlet table above |
| Split the lot | Each split lot carries the same persisted moisture/grade; no upgrade | `settle_elevator` grades per lot; `src/farmbench/engine/elevator.ts#binGradeAfterMixing` only worsens |
| Donate a refused lot | Refused only if a persisted hold/unsound/refusal exists | `#donationOutletDecision` |
| Pledge as collateral | Pledged at book value if no persisted refusal/hold | `#collateralOutletLotDecision`; this is the F6 gap |
| Second sale | The first sale consumes the lot (`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`) | `src/farmbench/engine/markets.ts#sellSpotLot` |

## Notes

- The dry-bean extreme moisture refusal (>22 %, `src/farmbench/engine/crop-quality.ts#DRY_BEAN_SEVERE_MOISTURE_PCT`) is evaluated from lot-carried moisture at every cash outlet that calls `settledLotPriceCents`; the coop path additionally checks the catalog severe gate.
- Splits/FM refusals are consistent *if* the lot carries the evidence, but no producer exists (F5 in `findings-and-fixes.md`).
- Mycotoxin risk caps the grade at `sample` at every outlet; it is not a hard refusal for dry bean (only moisture/splits/FM are).
- No runtime probe was authorized; the parity above is read from source.
