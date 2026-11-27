# Stage 6 — Settlement

**Verdict: Partially ready.** Cash really moves through graded dump/spoilage discounts and milk component pricing, but dumps are not booked as explicit ledger losses and no NAV line reconciles them.

## What works

- Sale revenue is reduced by `dumpShare` and `milkSpoilageShare` before the ledger post (`registry-livestock-sales.ts:714-753`); the subsequent `cash`/`inventory`/`livestock_sales` postings therefore carry the realised loss as missing receipts (`registry-livestock-sales.ts:763-800`).
- Night production is reduced by `(1 - tankDumpShareValue)` and zeroed at full dump (`livestock-tick-helpers.ts:501-518`, `livestock-tick.ts:1080-1083`), so the physical milk disappears before any sale.
- `WARM_TANK`/`COOLER_FAILURE` notices give an after-the-fact audit trail (`dairy-operations.ts:248-267`, `livestock-tick.ts` notice block).
- `milkSettlementValueCents` applies component/SCC multipliers to cash (`lat.md/enterprise-economics#Chains and sale paths`).

## What is broken / missing for an agent

- There is no `recordMilkDump`-style helper: no `dumpRecords`, `dumpedKg`, dumped value or `losses` ledger entry is persisted, and `MilkingResult.dumpedKg` exists but is not echoed in the sale/collect response.
- `computeDetailedNav` has no milk/tank/dump line, so an agent cannot reconcile heat-driven losses against NAV.
- Dumped milk still removes inventory lot value at sale only; a fully dumped night never creates a separate loss posting.

## How to fix

- Add one `recordMilkDump(state, herd, share, reason)` used by tick/collect/sale: persist a bounded dump record with kg/value/reason, post a balanced `losses`/`inventory` entry at the catalog milk price, and echo totals in observation and a NAV audit line.

## Citations

`lat.md/finance#Night settlement`; `lat.md/enterprise-economics#Chains and sale paths`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:714-800`; `src/farmbench/engine/livestock-tick-helpers.ts:501-518`; `src/farmbench/engine/dairy-operations.ts:34,248-267`; `src/farmbench/engine/scoring.ts:1201-1212`.
