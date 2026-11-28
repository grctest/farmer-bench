# Withdrawal parity

**Verdict: partially guarded.** Several strong gates exist, but the authoritative crop-lot consumption gate is still not called by every sale outlet.

## Intent

`lat.md/information-programs.md#Programs` and `lat.md/compliance-trade.md#Documents and label constraints` require holds to be state-derived; prompt §3.3 requires an active residue or withdrawal hold to block every outlet equally.

## Reality (source-verified)

- `src/farmbench/engine/food-safety.ts:438` — `lotConsumptionBlock` checks `lotHoldActive` (`RESIDUE_HOLD_ACTIVE`), quarantine/unsound grade, traceability and failed residue tests.
- A fresh call-site search this pass confirms its only callers are `engine/community.ts:354` and `tools/registry/community.ts:1267` — donation/neighbour consumption paths only.
- `src/farmbench/tools/registry/market-channels.ts` — graded lots have a separate `gradedLotSaleGate` returning `WITHDRAWAL_ACTIVE`; `engine/livestock-sale-gate.ts`/`engine/markets.ts` apply `matchingWithdrawalActive` to livestock/product sales; `logistics.ts` calls `assertLotSaleable` at elevator settlement.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — a fresh grep for `lotConsumptionBlock|assertLotSaleable|hold|residue|withdrawal` returned **no matches** (source-verified absence).

## Observed

Source-verified only. The "same lot, different outlet" route through `sell_spot` still has no crop-lot residue gate; `settle_elevator` and graded direct channels do have gates.

## Classification

**Partially guarded / Medium (OPEN).** The gap is narrower than "no gate": withdrawal is enforced for graded lots, livestock products and elevator settlement, but a raw crop lot with an active residue hold is not blocked by `sell_spot`.
