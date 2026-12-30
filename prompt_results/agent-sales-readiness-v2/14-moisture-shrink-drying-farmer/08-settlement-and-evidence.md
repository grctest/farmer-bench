# Stage 8: Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Docs consulted

- `lat.md/enterprise-economics.md#Chains and sale paths` — `settledLotPriceCents` as the payable authority.
- `lat.md/crop-operations.md#Hauling and storage` — elevator settlement and ticket.
- `lat.md/marketing-channels.md#Elevator and freight` — the live elevator path.
- `lat.md/scoring.md` — inventory/NAV basis (the inventory bucket sums `lot.valueCents`).

## Runtime evidence (`runtime-probed`, fixed seed 1)

### One-day sales scenario

`runSalesMechanicScenario('grade_moisture_settlement', '1')` (the repository's own scenario in [scripted.ts:798](/workspace/farmer-bench/src/farmbench/runner/scripted.ts:798)):

- `outcome`: `completed`; `toolCodes`: `[{ settle_elevator, OK }]`; `ledgerBalanced`: `true`.
- `targetValueFlowCents`: **43,891** — for the 100-bu lot at 16% moisture (`grainLotState` value 50,000c), the elevator ticket paid 43,891c after shrink/fee/grade.
- `openingNavCents`: 22,228,500; `terminalNavCents`: 22,186,835; `profitCents`: −41,665. The synthetic lot was booked at 50,000c and the settlement paid 43,891c; the scenario also applies its terminal-basis scoring, so the reported NAV delta is larger than the lot-level cash shortfall.

### Cycle-level NAV and cash probe

1,000 bu corn at 20%, booked at 460,000c:

| Route | Cash delta | Terminal NAV delta |
|---|---|---|
| `settle_elevator` (wet) | **+347,663c** | **−112,158c** |
| `dry_batch` to 15% + `sell_spot` | **+366,165c** | **−93,685c** |

- The cash effects are posted to the `cash` account and the ledger remains balanced; `sellSpotLot` credits `crop_sales`, debits `storage` for the drying fee, and debits/credits cash for net proceeds ([markets.ts:1060-1100](/workspace/farmer-bench/src/farmbench/engine/markets.ts:1060)).
- `settle_elevator` calls `recordBuyerSale(sale.state, dest, finalRevenue)` ([logistics.ts:2092](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2092)), so buyer standing moves with the settled sale as well.
- The wet route's cash difference matches the expected wet penalty: 932.5 paid bu × 405c − 30,000c fee = 347,663c. No extra `moistureDiscountCents` payment or deduction appears anywhere in cash.

### Full-year status: not completed

- A full 365-day dispatcher season is 1,460 phases. One measured `end_phase` call in the same seed-1 tree took **5,998 ms**, so a full season is well over two hours even without observation overhead.
- To keep the audit reproducible, the evidence here is the seed-1 targeted dispatcher settlement probes plus the repository's own `grade_moisture_settlement` scenario. No live model provider was invoked.
- The full-year check remains a blocker for the "whole year" question; it does not change the conclusion that the moisture mechanic is real (not cosmetic) because cash, ledger, NAV and buyer standing all move in the targeted runs.

## What works

- Value genuinely lands in cash and the double-entry ledger on both `sell_spot` and `settle_elevator`.
- The ticket reconciliation guard fires if posted cash disagrees with the ticket.
- NAV falls by the realized wet penalty on settlement (the wet lot is marked down when sold).
- Buyer standing is updated through `recordBuyerSale`.

## What is broken or missing

1. **The wet-grain book value is overstated until settlement.** Inventory NAV is the sum of `lot.valueCents` ([scoring.ts:852](/workspace/farmer-bench/src/farmbench/engine/scoring.ts:852)) and `harvestToInventory` does not apply a moisture adjustment ([harvest.ts:946-954](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:946)). A 20% lot booked at 460,000c produced a −112,158c NAV drop only when it was settled. An agent watching NAV sees no wet-grain warning before sale.
2. **The advisory moisture discount shows up in the settlement response even though it is not posted.** `settle_elevator` reports `moistureDiscountPreviewCents: 46` and `projectedMoisturePctAfterDrydown: 20` ([logistics.ts:2269-2276](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:2269)) with no matching ledger line. This is the main cosmetic-looking seam: a real cash settlement paired with a non-cash advisory discount.
3. **No full 365-day season evidence.** Because of the dispatcher cost, a full-year wet-vs-dry run was not executed; the one-day `grade_moisture_settlement` scenario and targeted cycles are the complete runtime evidence.

## Fixes

- Mark wet grain at a moisture-adjusted basis (or disclose `wetBookValueOverstatementCents`) so NAV and the sale quote agree before settlement.
- Remove the non-cash `moistureDiscountPreviewCents` from the settlement response or label it explicitly as advisory; ideally make the moisture discount a ticket line if it is meant to be a mechanic.
- Add a low-cost accelerated season harness (disable per-tick spatial validation/observation rebuilds) so a full 365-day audit can verify the wet/dry route over a whole year.

## Evidence

- `source-verified`: `scripted.ts#runSalesMechanicScenario`, `markets.ts#sellSpotLot`, `scoring.ts#collectRawSums`, `logistics.ts#settle_elevator`.
- `runtime-probed`: seed-1 `grade_moisture_settlement` (ledger balanced; target cash 43,891), wet NAV/cash probe, dry NAV/cash probe; transcripts in [verification.md](verification.md).
