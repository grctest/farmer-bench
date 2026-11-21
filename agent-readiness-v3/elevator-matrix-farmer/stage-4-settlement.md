# Stage 4 — Settlement

## Intended behavior

`lat.md/marketing-channels#Marketing channels#Elevator and freight` names `buildSettlementTicket`, `elevatorSettlementCents`, `elevatorMoistureDisposition`, and `inspectionDefectReveal`; `lat.md/crop-operations#Crop operations#Hauling and storage` covers bin prep, spoilage, and wet holding; `lat.md/events-markets#Markets and risks#Markets and prices` says spot sales settle against graded lots. The tool description for `settle_elevator` promises drying, shrink, grade and mycotoxin dockage, an optional defect reveal, and a line-item ticket.

## What works now

Verified on seed 1 through `settle_elevator` with injected elevator-receivable lots (working around the F-01 haul crash):

- **Grade reaches cash.** 1,000 bu corn at 460c: `US No. 1` nets 460,000c; `US No. 3` nets 437,000c; wet `sample` nets 324,608c. The haircut comes from the live rate table `gradeDiscountFromPriceCents` / `qualityAdjustedPriceCents` (`src/farmbench/engine/market-sale-paths.ts:21-68`), not the dead table helper in `elevator.ts` — consistent with `lat.md/marketing-channels`.
- **Moisture disposition and dockage are live.** An 18% corn lot above the 15% drying gate pays 24,000c drying and 40.5 bu shrink; a 20% `sample` lot pays 40,000c drying and 67.5 bu shrink (`src/farmbench/tools/registry/logistics.ts:621-662`; helpers `elevatorMoistureDisposition` at `elevator.ts:313-334`, `elevatorScaleShrink` at `:204-243`). `sell_spot` additionally refuses a lot above the catalog severe-moisture gate with `ELEVATOR_REJECTED` plus an `enablingTool: 'manage_storage' / dry_batch` hint (`markets.ts:354-377`).
- **Cracked, bin-mixing, mycotoxin, inspection, and queue dockage** post real ledger entries; the ticket prints every line and sums exactly to net (`logistics.ts:708-872`, `buildSettlementTicket` at `elevator.ts:716-759`).
- **Caller price cannot mint money.** `priceCentsPerBu: 1` was ignored (`ignoredArgs: ['priceCentsPerBu']`, probe); settlement marks to `marketPrice` and the lot's authoritative settled value via `settledLotPriceCents` (`market-sale-paths.ts:104-172`).
- **Inspection defects are seeded, opt-in, and only downgrade** (`logistics.ts:771-789,878-891`; `elevator.ts:590-648`). On the seed-1 probe `inspect: true` on a clean dry lot reported `revealed: false, defectRate: 0.03`.
- `sellSpotLot` decrements the exact lot, reduces its book value, and posts a balanced `cash`/`crop_sales` ledger entry (`src/farmbench/engine/markets.ts:376-502`).

## What is broken or missing now

- **The live settlement route is unreachable without a crash** (F-01): a lot with `storageStructureId: 'elevator'` only comes from `applyHaulWorkOrder`, which creates a state the invariant rejects on the next tick. All the working math above was therefore verified with an injected structure, not with a clean public-tool playthrough.
- **`elevatorSettlementCents` and `gradeDiscountTableCents` are dead.** `elevatorSettlementCents` (`elevator.ts:246-256`) and the table lookup (`elevator.ts:259-267`) are exported only through `public/engine-markets.ts:38-40` and `public/engine.ts:479,536`; live code uses `sellSpotLot` plus separate ledger postings. The reported `gradeDiscountCents` on the ticket data is informational — the actual haircut is already inside the per-unit price (`logistics.ts:790-800,861-872`).
- **Moisture price dockage is shrink/drying only.** A wet but in-grade lot kept its 460c price and was punished only through shrink and drying (probe), which is a defensible design but should be stated in the tool description so an agent does not expect a per-point price discount from `elevatorMoistureDisposition`.

## Exact fixes

1. Land the stage-3 F-01 fix (canonical elevator structure or `atElevator` flag) first; then add a dispatcher regression test that books, hauls, activates, advances a day, settles with `inspect: true`, and asserts grade/shrink/drying/ticket totals against the posted cash delta.
2. Either route settlement through `elevatorSettlementCents` as the single net calculation (and keep `buildSettlementTicket` as its line-item rendering) or delete the dead helper and update `lat.md/marketing-channels#Elevator and freight` so it no longer advertises it as the settlement path.
3. Document in the `settle_elevator` description that grade is embedded in the per-unit price and moisture is charged as shrink plus drying, and expose the chosen `handlingProfile` gate values in `data` for agent legibility.
