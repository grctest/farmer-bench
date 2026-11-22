# Stage 6 — Settlement

Do milk sales and the cost of dumps settle to cash and NAV? **Sales do; dumps do not.** The milk path posts real cash with quality applied, but a dump is a silent inventory decrement with no ledger posting and no NAV bucket.

## What works

- `manage_livestock collect` books a ledger-neutral milk lot at catalog value: `milkCollectValueCents` prices it (`src/farmbench/engine/dairy-operations.ts:455-467`), the handler posts `inventory` debit / `livestock_sales` credit (`tools/livestock/registry-livestock.ts:773-803`) and stamps `lastMilkDay`/`lastMilkYear` (`:809-812`). [[lat.md/finance#Ledger]]
- `sellLivestockProduct` settles cash: it applies `milkSettlementValueCents` (`registry-livestock-sales.ts:561`), removes the graded lot from inventory (`:612-634`), posts `cash` debit and `inventory`/`livestock_sales` balancing entries (`:636-665`), updates `finance.cashCents` from the ledger (`:667-690`), and records buyer reputation. Component/SCC quality therefore reaches cash, as promised by [[lat.md/enterprise-economics#Chains and sale paths]].
- The night ledger and finance pipeline are shared with every other enterprise, so milk cash flows through the same double-entry and NAV fold as crop and livestock sales (`[[lat.md/finance#Night settlement]]`, `[[lat.md/scoring#NAV and outcomes]]`).

## What is broken or missing for an AI agent

- **F-05 — dumps are not settled.** The tick's full dump overwrites `productUnits: 0` (`livestock-tick.ts:1013`); the collect dump decrements `productUnits` and returns `dumpedUnits` (`registry-livestock.ts:722-748`); the night-emergency path does the same (`labor.ts:1232-1240`). None posts a `losses` or `inventory` write-down, and none persists a value. The loss is *implicit* missing revenue, so an agent cannot reconcile "milk dumped" against its cash statement. [[lat.md/finance#Night settlement]]
- **F-04 — spoilage discount never reaches cash.** `milkSpoilageShareApplied` is reported in the sale response (`registry-livestock-sales.ts:722`) but is 0 in every reachable sale because warm milk is blocked at `:394-440` first (Stage 4). There is no partial settlement for degraded-but-saleable milk.
- **No NAV/counterfactual signal.** `scoreFarmRun` has no milk-quality, tank or dump bucket; the only way cold-chain play could change the score is through the volume of cash sales, and with F-01/F-02/F-04 the cold chain barely affects volume. `buildObservation` surfaces neither dumped value nor spoilage loss, so the agent cannot attribute a cash shortfall to heat. [[lat.md/scoring#NAV and outcomes]]
- **Double accounting risk once wired.** Because the graded tick haircut and the binary collect block both fire (Stage 3), a future "dump cost" line added to one path without removing the other would overstate the loss.

## How to fix

1. Have every dump path (tick, collect, night emergency) call one shared `recordMilkDump` helper that mutates `productUnits`, appends a bounded `dumpRecords` list on the herd, and posts a balanced `losses`/`inventory` ledger entry valued at the catalog milk price.
2. Echo `dumpedKg`, `dumpedValueCents` and `spoilageDiscountCents` in the sale/collect response and in `buildObservation`, so the realized cost of dumps is auditable.
3. Add a `dumpLossCents`/`spoilageLossCents` line to the detailed NAV breakdown (`scoring.ts#computeDetailedNav`) and a metamorphic check that a warmed-tank run has strictly lower cash and NAV than a protected control on the same seed.

## Evidence

Source-verified: `dairy-operations.ts:455-467`; `tools/livestock/registry-livestock.ts:722-748,773-812`; `tools/livestock/registry-livestock-sales.ts:394-440,561,612-690,714-723`; `livestock-tick.ts:1004-1014`; `tools/registry/labor.ts:1232-1240`; `scoring.ts#scoreFarmRun`/`#computeDetailedNav`; `[[lat.md/validity#Exploits, metamorphic, and counterfactual]]`. Runtime settlement probe blocked by environment EIO (folder README).
