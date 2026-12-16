# Stage 6 — Lot IDs and no bushel fallback

**Verdict: fully functional.** Zone lots are unique, per-cut, provenance-bearing and cannot be sold or consumed as grain.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | inventory, `sell_direct`, `sell_product` | source-verified |
| Reachable | pass | flower lot, channel capacity | source-verified |
| Executed | pass | `harvestZone` lot minting (`L-<field>-<zone>-<crop>-Y<year>[-cutN]`, 1364-1366), `processHarvestLot` (`postharvest.ts`) | source-verified |
| Effective | pass | duplicate ids prevented by deterministic key + year/cut; `gradedLotSaleGate` (`value-added-processing.ts`), `settledLotPriceCents` (`market-sale-paths.ts`) enforce unit and grade | source-verified |
| Observable | pass | lot unit/grade/quantity in inventory |
| Settled/durable | pass | inventory consumed once; cash once |

## Trace

- Engine: `harvestZone` (`crop-zones.ts:1365`), `processHarvestLot` (`postharvest.ts`), `gradedLotSaleGate` (`value-added-processing.ts`), `settledLotPriceCents` (`market-sale-paths.ts`), `marketsToolEntries`, `marketChannelsToolEntries`.

## Notes

A bunch lot cannot enter the elevator/futures/oil-crush paths (unit gates), and the florist/cull channels accept only flower grades. ZO-06 is resolved: cull bunches have an outlet. The only caveat is the shared `L-` prefix (FZ-4), not a unit fallback.
