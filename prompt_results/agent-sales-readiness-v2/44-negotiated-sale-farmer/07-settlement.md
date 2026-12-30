# 07 — Settlement

**Question.** Does `settle_negotiated_sale` post real cash or a receivable at the agreed price?

**Answer.** Yes — it posts **cash** (one settlement mode), consumes the lot, and moves buyer standing.

## Source trace

`settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts`, order 120.5):

1. unknown session → `UNKNOWN_SESSION`;
2. expired window → session persisted `expired`, code `EXPIRED`, `enablingTool: 'reopen_negotiation'`;
3. non-output subject → `VALIDATION_ERROR` ("only output negotiations settle as sales");
4. no accepted offer / no agreed price → `PRECONDITION_FAILED`;
5. `note === 'settled'` → `ALREADY_SETTLED`;
6. lot must exist with quantity > 0 (`UNKNOWN_LOT`), must match the session's subject lot when that names a real lot (`VALIDATION_ERROR`), and the accepted offer's unit must equal the lot unit;
7. quantity = accepted-offer quantity, else the lot quantity; refused with `INVENTORY_SHORT` when it exceeds the lot;
8. band gate (see `06-hard-band.md`);
9. `buyerStandingBlock` → `BUYER_SUSPENDED` with `enablingTool: 'appeal_contract_default'`;
10. `sellSpotLot(..., agreedPriceCents, ..., 'cash', ..., engineDerived=true, markCents)` consumes the lot and posts a balanced ledger entry;
11. `recordBuyerSale(...)` updates buyer standing/reputation;
12. session gets `note: 'settled'`.

## Probe evidence (seed 1, `probes/probe-negotiation-loop.output.txt`)

| Measure | Before | After |
|---|---|---|
| `cash` ledger balance | 10,000,000 | 10,300,000 (`+300,000`) |
| lot quantity | 10,000 | 9,000 |
| buyer standing score | 50 | 52 (priceMultiplier 1.002, termsMultiplier 1.004) |
| `finance.cashCents == ledger cash` | — | `true` |
| ledger balanced | — | `true` |

- Settlement payload: `priceCents: 300`, `quantity: 1000`, `revenueCents: 300000`, `counterpartyId: 'elevator-staff'`, `dryingFeeCents: 0`.
- Re-settle → `ALREADY_SETTLED`.
- Standing moved because `counterpartyId` for a buyer profile is `COUNTERPARTY.elevatorStaff` (`lat.md/community-welfare.md#Counterparty reputation`).

## Scope note

The tool has a single cash path (`'cash'` settlement mode). There is no "receivable" branch for a negotiated sale — a negotiated output sale is paid at settlement. That is consistent with `sellSpotLot`'s contract.

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **pass**

