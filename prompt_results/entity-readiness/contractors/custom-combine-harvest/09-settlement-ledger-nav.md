# Stage 9 - Settlement and ledger/NAV

**Gate (Settled and durable):** `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at the locked `ratePerAcre * acres`; no second charge at work-order completion; `scoreFarmRun` counts the expense and any delivered grain in NAV; the +2 honouring hit is applied once; the inventory side of the crop survives the next tick and the year boundary.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Immediate cost posting | One balanced entry `contractor_expense` (or `structures` for tiling) / `cash` for `round(ratePerAcre*acres)` (`hire-contractor.ts:777`, `:1211-1226`) | source-verified |
| Booked cost posting | Same entry once at settlement, then the booking is removed (`coop-system.ts:1414-1434`, `:1435-1437`) | source-verified |
| No second charge at completion | The synthetic completion (`applyCropWorkOrderCompletion`) never posts the contractor fee; the fee is posted only by the hire handler or the settlement wrapper | source-verified |
| Charge is exactly the locked cost | `costCents = item.amountCents` at Night (`coop-system.ts:1156`); the booking stored `round(ratePerAcre*acres)` (`hire-contractor.ts:613`, `:646`) | source-verified |
| +2 applied once on honour | Immediate `adjustReputation(...,2,...)` (`hire-contractor.ts:1262-1276`); booked once at settlement (`coop-system.ts:1427-1454`); the booking is removed so a replay cannot hit twice | source-verified |
| NAV counts the payable before settlement | `outstandingObligationsCents` adds every unsettled `contractor_booking` (`scoring.ts:1554-1586`), and `navCore` subtracts obligations (`scoring.ts:790-860`) | source-verified |
| NAV counts the delivered grain | Harvested lot is appended to `state.inventory` (`crop-completion-harvest.ts:1661-1666`); inventory is a NAV asset (`scoring.ts` `navCore`) | source-verified |
| Durable across tick/year | Inventory and `harvestSummaries` (4-year retention) persist in state (`harvest-summary.ts`); no booking-owned mutable record holds the lot | source-verified |
| **Perennial: harvest minted, cost skipped** | see stage 2: `coop-system.ts:1347-1358` defers after a successful perennial cut; the 25% forfeiture follows later | source-verified |
| **Harvest summary cost mismatch** | Summary cost = stand harvest cost + repair delta, not the locked contractor cost (`crop-completion-harvest.ts:1723-1731`) | source-verified |
| **Repair debit for contractor machine** | `postHarvestLedger` debits repairs/cash for rock damage even with no owned machine (`crop-completion-harvest.ts:553-573`) | source-verified |
| Pay-without-harvest without catalog | The contractor fee posts even when the harvest branch did not run (`hire-contractor.ts:866-994`, `:1211-1226`) - CH-01 | source-verified |
| Grain handling at Night | `applyCropWorkOrderCompletion(..., undefined, seed)` (`coop-system.ts:1012-1019`) - wet-holding/handling class diverge from the immediate path | source-verified |

## Trace

- **Tool/schema:** `hire_contractor`; `cancel_contractor_booking`; `settleDueContractorBookings`.
- **Registration/availability predicate:** as stage 1.
- **Handler:** `hireContractorToolEntry.invoke`; `settleDueContractorBookings`.
- **Engine mutation:** ledger, cash, inventory, harvest summary.
- **Scheduler/Night caller:** labor Night pass (`labor-system.ts:550-555`).
- **Persisted state/invariants:** ledger balance, cash invariant, unique lot ids, scheduled item shape.
- **Observation:** postings, inventory, harvest summary through `manage_harvest status`.
- **Ledger/NAV settlement:** `contractor_expense` / cash; booking liability in NAV; lot value in inventory NAV.
- **Exact source symbols:** `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`, `outstandingObligationsCents`, `settleDueContractorBookings`, `upsertHarvestSummary`.
- **Evidence class:** source-verified.

## Assessment

Partial. For a normal annual whole-field harvest the money and the grain are both real and single-shot: one locked-cost posting, one +2, a NAV payable before settlement, and an inventory asset that outlives the booking. The settlement is not uniformly correct: a perennial cut is minted but not charged (CCH-C2), the harvest summary reports a cost that is not the contractor cost (CCH-M14), a stony field books a repair that belongs to the contractor's machine (CCH-M13), the Night path drops grain handling (CCH-H3), and a catalog-less caller can be charged with no harvest at all (CCH-M12, prior CH-01).
