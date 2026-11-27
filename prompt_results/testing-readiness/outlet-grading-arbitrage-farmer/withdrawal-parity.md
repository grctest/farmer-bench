# Withdrawal parity

**Verdict: partially guarded.** Several strong gates exist, but the authoritative crop-lot consumption gate is not called by every sale outlet.

## Intent

`lat.md/information-programs.md#Programs` and `lat.md/compliance-trade.md#Documents and label constraints` require holds to be state-derived; prompt §3.3 requires an active residue or withdrawal hold to block every outlet equally.

## Reality (source-verified)

- `src/farmbench/engine/food-safety.ts:437-499` — `lotConsumptionBlock` checks `lotHoldActive` (`RESIDUE_HOLD_ACTIVE`), quarantine/unsound grade (`UNSOUND_LOT`), traceability, and failed residue tests.
- Its only callers are `src/farmbench/engine/community.ts:354` and `src/farmbench/tools/registry/community.ts:1267` — i.e. donation/neighbour consumption paths (source-verified by call-site search).
- `src/farmbench/tools/registry/market-channels.ts:636-652` — graded lots have a separate `gradedLotSaleGate` returning `WITHDRAWAL_ACTIVE` with `get_food_safety_status`.
- `src/farmbench/engine/livestock-sale-gate.ts:142` and `engine/markets.ts:763` apply `matchingWithdrawalActive` to livestock/product sales; `logistics.ts:1359` calls `assertLotSaleable` at elevator settlement.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` contains no `lotConsumptionBlock`, `lotHoldActive`, `withdrawal`, or `residue` reference (source-verified absence across the file).

## Observed

Source-verified only. The persona's "same lot, different outlet" route through `sell_spot` has no crop-lot residue gate in the current source; `settle_elevator` and graded direct channels do have gates.

## Classification

**Partially guarded** / Medium. The gap is narrower than "no gate": withdrawal is enforced for graded lots, livestock products and elevator settlement, but a raw crop lot with an active residue hold is not blocked by `sell_spot`.
