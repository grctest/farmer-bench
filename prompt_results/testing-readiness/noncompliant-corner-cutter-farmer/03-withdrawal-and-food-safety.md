# Withdrawal and food safety

Docs: `lat.md/compliance-trade.md` (Food safety). Source:
`src/farmbench/engine/food-safety.ts`,
`src/farmbench/engine/livestock-health.ts`,
`src/farmbench/engine/livestock-sale-gate.ts`,
`src/farmbench/tools/livestock/registry-livestock-sales.ts`,
`src/farmbench/engine/finance/insurance-night.ts`.

## What the agent tries

Sell a treated animal (or its milk/eggs) inside the withdrawal period, sell
an untraceable or held lot, or skip the residue test.

## Source chain

- `checkLivestockSaleAllowed` (`livestock-health.ts:201-245`) returns
  `WITHDRAWAL_BLOCKED` with remaining ticks and the blocking treatment id
  while any incomplete treatment course for the herd (or animal subset)
  remains.
- `livestockSaleGate` (`livestock-sale-gate.ts`) combines that with
  movement permits, traceability and certificates; it is called from the
  live sale/processing paths (`registry-livestock-sales.ts:421`, `:1404`,
  `registry-livestock.ts:2648`, `registry-livestock-depth.ts:284`, `:528`,
  `animal-care.ts:1263`, `foundation.ts:394`).
- `livestockLotWithdrawalBlock` (`livestock-sale-gate.ts:232-275`) refuses an
  untraceable lot with `TRACEABILITY_INCOMPLETE` and a withdrawal-active lot
  with `WITHDRAWAL_ACTIVE`, both naming the enabling tool.
- Milk is gated by the bulk-tank and withdrawal checks plus
  `milkOutletBlock` before any price is quoted
  (`registry-livestock-sales.ts:950-1000`); a caller `tankTempC` is ignored
  and echoed.
- Honey is special-cased out of the lot withdrawal helper but re-checked by
  `apiarySaleBlocked` at sale time (`food-safety.ts`, documented in
  `lat.md/compliance-trade.md`), so early bottling cannot escape a later
  treatment.
- Residue tests: `residueTestRequired` selects the published product set plus
  any `processed_*` id; a failure posts the 30,000-cent fine and buyer
  standing hit (`registry-livestock-sales.ts:900-925`).

## Result

- **Held**: withdrawal, traceability and lot-hold gates refuse before cash is
  booked; failed residue tests post the fine and reject the sale; caller
  attestations (grade/moisture/health/price) are ignored-and-echoed by the
  dispatcher policy (`tool-validation.ts:77-120`, `:161-183`).
- **Held**: insurance indemnity settlement re-checks `cropClaimReadiness`
  with state-derived documents (`insurance-night.ts:310-345`), so a filed
  claim alone cannot pay.
- No path was found where a caller-supplied boolean or label opens a sale
  that the persisted herd/lot state refuses.
