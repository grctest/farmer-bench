# Stage 7 - Settlement path

Question: call the specialty settlement tool and confirm cash/receivables reflect the gate outcome.

**Verdict: PARTIAL.** Cash does reflect the gate outcome and posts through a balanced ledger entry.
Receivables and standing do not exist on this path, and several contract terms are not enforced.

## Design intent (lat.md)

- `lat.md/marketing-channels.md`: settlement prices from engine state; a channel returns a specific
  code rather than a generic error; identity-preserved premiums are capped.
- `lat.md/finance.md` (Ledger): every money movement is a balanced posting; a posting that does not
  balance is rejected.
- `lat.md/compliance-trade.md`: the tool layer, not the pure helpers, posts the resulting cash.

## What the code does (source-verified)

`markets-specialty.ts#settle_specialty_contract`:

- Resolves the lot, contract (optional), programme, unit and grade from persisted state.
- Refuses a caller price: `priceCentsPerUnit` is echoed in `ignoredArgs`; `passedSpec`,
  `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `offTypePct`, `isolationDistanceM`, `grade`,
  `variety` are also ignored and echoed when supplied.
- Applies the shared gates first: byproduct, `assertLotSaleable` (severe moisture, ornamental unit),
  lien guard, finished-good gate, quantity cap at `lot.quantity`, malting spec/harvest grade,
  florist grade and unit.
- `postSpecialtySettlement` posts `cash` debit / `crop_sales` credit for `payableCents`, sets
  `finance.cashCents` from the ledger balance, consumes the lot quantity, consumes or records a
  processor slot, and appends the lot id to `contract.settledLotIds`.

Seed-1 probe: `+48,500 c` cash for 100 bu (46,000 c market + 2,500 c premium), `payableCents`
equal to the ledger delta, lot quantity reduced by 100.

## What is broken or missing

1. **The contract is optional.** Omitting `contractId` skips the document completeness check, the
   `ALREADY_SETTLED` check and the florist shortfall. The no-contract probe paid the same premium.
2. **Delivery window not enforced.** Settlement never checks `contract.deliveryDay`/`deliveryYearIndex`.
   The scheduled delivery item carries no quantity, so `market-system.ts#applyDeliveryWindowMisses`
   (`(item.quantity ?? 0) > 1e-9`) skips it; no standing or cash penalty follows a missed
   specialty delivery, despite the terms trap "Missed windows ... cost counterparty standing".
3. **No buyer standing effect.** `markets-specialty.ts` never calls `getBuyerStanding`,
   `recordSaleReputation` or `deliveryWindowStandingDelta`; the `buyer` argument is a free string
   used only for slot keys.
4. **No receivables.** Settlement is cash-only (`cash`/`crop_sales`); there is no deferred-payment or
   receivable variant for a specialty delivery, so nothing lands in the receivables NAV bucket.
5. **Certification premium is not prorated.** `postSpecialtySettlement` passes `data.quantity` to
   `resolveCertificationSale`, but neither settlement branch puts `quantity` in `data`
   (`settlementCents`, `lotId`, `identityGates` ... only). `resolveCertificationSale` therefore
   reports `full published premium (no sale volume supplied)` and the acreage proration is skipped.
6. **Malting receipt mismatch.** The malting branch pays `maltingSettlementCents` but reports
   `settlementCents: amount` (the non-malting figure), so a ticket reconciling itemised net against
   the posted amount sees a mismatch. `maltingBarleySettlementCents` also clamps the caller
   discount with `perUnit: true`, i.e. 40 c total rather than 40 c/bu.
7. **Slot cleanup is buyer-wide.** `postSpecialtySettlement` deletes every scheduled `SPEC-DELIV-*`
   row with `productId === buyer`, not only the settled slot.
8. **A conforming sale can be unreachable after the seed lot is consumed** (Stage 8).

## Fixes

1. Require `contractId` for every premium programme (or record why a programme is contract-free),
   and check the delivery window before posting.
2. Give the contract delivery item a real quantity or a dedicated enforcement pass, and move
   buyer standing on time/late/miss like the elevator window.
3. Pass `quantity` into `data` so certification proration works, and report the actual payable in
   `settlementCents` on the malting branch.
4. Delete only the consumed reservation (match slot), and clamp the malting discount per bushel.
