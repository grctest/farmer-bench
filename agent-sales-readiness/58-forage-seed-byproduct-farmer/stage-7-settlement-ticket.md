# Stage 7 — Settlement ticket

The agent needs a real settlement ticket: hay revenue must post to cash/receivables, inventory must be debited, and no phantom seed/byproduct revenue may appear. Hay settlement is genuine and balanced; the absence of seed/byproduct revenue is a consequence of those paths not existing (Stages 5–6), so there is no phantom-mint bug — but also no byproduct value flow.

## What works

- `sell_forage` delegates to `sellSpotLot` (`src/farmbench/tools/registry/markets.ts:1005-1015`; engine `src/farmbench/engine/markets.ts:376-494`). `sellSpotLot` computes `grossRevenueCents = paidQuantity * priceCentsPerUnit`, posts cash (or `receivables` when `settlementAccount='receivables'`) at `:427-431`, reduces the inventory lot's `quantity` and `valueCents` at `:432-444`, and posts a balanced ledger — debit `cash`/`receivables`, credit `crop_sales` (and `storage` for drying fees) at `:445-484`. Probe: a 100 kg hay sale returned `ok:true, code:OK, revenueCents:1800` with cash mutation. [[lat.md/events-markets#Markets and prices]] [[lat.md/finance#Ledger]]
- `sell_forage` reports `priceCentsPerKg`, `revenueCents`, `lotId` and `quantityKg` in its result (`markets.ts:1016-1026`), giving the agent an auditable ticket.
- `sellLivestockProduct`'s settlement applies quality multipliers to cash (`registry-livestock-sales.ts:272-280`) and adjusts `counterpartyStanding['livestock_buyer']` on a rejected residue test (`:347-373`); buyer standing is a genuine state field here. [[lat.md/marketing-channels#Direct channels]]

## What is broken or missing for an AI agent

- **Hay revenue ignores the tested grade.** The cash posted is `catalogPrice × 1.0`, so even though the test revalued book `valueCents` upward/downward (`forage.ts:374-380`), `sellSpotLot` reduces `valueCents` by the lot's proportional book value and credits only the flat cash amount — book and cash diverge. The ticket does not reconcile RFV.
- **No phantom seed/byproduct revenue is possible, but no real revenue is possible either.** Because `sell_product`/`sell_forage` reject seed and byproduct ids (Stage 5/6 probes), there is no revenue account or ledger credit for them; this is internally consistent, not a mint exploit.
- `sell_forage` always uses `settlementAccount = 'cash'` (default in `sellSpotLot`); there is no hay receivables/deferred-payment option analogous to marketing contracts, so the agent cannot use hay to build a receivables position. [[lat.md/marketing-channels#Forward contracts and collections]]

## How to fix

- Once Stage 3 is fixed, add a `testedRfv` / `rfvFactor` line to the `sell_forage` result and confirm `revenueCents` equals the RFV-adjusted price × quantity, reconciling book and cash.
- Add a `settlementAccount` / `channel` argument to `sell_forage` if deferred hay payment or buyer-standing effects are desired.

## Evidence

Source-verified: `markets.ts:1005-1026`; `engine/markets.ts:376-494` (cash/receivables posting, inventory reduction, ledger entries); `registry-livestock-sales.ts:272-280,347-373`; `forage.ts:374-380`. Probe (seed 1): hay sale `revenueCents:1800` on 100 kg at 18 ¢/kg; seed → `VALIDATION_ERROR`/`UNKNOWN_ID`; whey → `UNKNOWN_ID`. [[lat.md/validity-evidence#Baselines]]
