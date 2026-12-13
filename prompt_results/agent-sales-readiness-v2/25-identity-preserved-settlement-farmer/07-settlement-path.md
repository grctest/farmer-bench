# Stage 7 - Settlement path

Question: call the specialty settlement tool and confirm cash/receivables reflect the gate outcome.

## Evidence chain

- Tool: `settle_specialty_contract` (`markets-specialty.ts:811`), action `settle_specialty`, registered via `specialtyMarketToolEntries` (`registry.ts:171`).
- Order of gates: lot existence/ownership/empty, quantity cap (`quantity = min(requested, lot.quantity)`, `:988-1002`), contract/document check (`:1004-1044`), programme scope/unit for flowers (`:1046-1148`), persisted identity gates (`:1149-1236`), settled price (`:1251-1326`), discount clamp (`:1342-1351`), IP settlement (`:1363-1417`), malting branch (`:1423-1595`), posting (`:1611-1648`).
- Cash: `postSpecialtySettlement` posts `cash` debit / `crop_sales` credit for `payable` and updates `finance.cashCents` (`:1800-1822`). There is no receivable on this path; a processor slot reservation is a separate scheduled `delivery` intent with `amountCents: null` (`:1671-1709`).
- Failure outcomes post nothing: `IDENTITY_GATES_FAILED` returns the unchanged state (`:1222-1236`); `MISSING_DOCUMENT` likewise (`:1028-1038`).

## What works

Cash exactly reflects the gate outcome: premium and cap when conforming, zero when rejected, discounted canola when diverted. Caller price marks never change the payable.

## What is broken or missing

- **The malting branch reports the wrong settlement figure.** `postSpecialtySettlement` is called with `maltingSettlementCents` as payable, but the response data sets `settlementCents: amount` (`markets-specialty.ts:1562-1575`), where `amount` is the commodity contract amount before the malting/feed price outcome. A failed-spec lot can therefore show a higher `settlementCents` than the cash it received - the same "discount erased in the report" pattern the code comment at `:1409-1412` warns about.
- A caller `discountCents` within the cap is applied to `amount` but dropped when IP gates pass, because `ipBaseCents` uses `ipSettlementCents` (`:1413`) and is not echoed as ignored.
- On a lot with no persisted identity/contract, settlement pays the flat commodity amount with no IP premium and no identity check; the response does not say the IP path was bypassed.

## Agent impact

The agent cannot trust `settlementCents` in the malting response, and cannot tell from the response that a non-IP lot was settled without gates.

## Fix

- Report `settlementCents: maltingSettlementCents` (and keep `amount` as `commodityContractCents`).
- Echo `discountCents` whenever it is not applied.
- Add `identityPath: 'persisted-gates' | 'none'` to the response.
