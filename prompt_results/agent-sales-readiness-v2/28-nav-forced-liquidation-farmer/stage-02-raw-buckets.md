# Stage 2: Raw buckets

**Auditor question.** Trace collectRawSums; do the summed buckets correspond to assets the agent can actually own?

## Design claim

Bucket sums should cover owned, realizable assets without double-counting.

## Source-verified evidence

`engine/scoring.ts#collectRawSums` (`:535-620`) is module-private (not exported; a public-name probe finds no export). It sums inventory + feed reserves, machinery resale, structures plus `infrastructureAssetNavCents` and `manureFacilityNavCents` as named sub-buckets of structures (`:550-565`), and calls `pricers.ecosystemCredits`/`defaultEcosystemCreditsCents` (`:592-594`). `assembleNav` applies haircuts once (`:650-725`). `computeNav` and `forcedLiquidationBreakdown` both go through `navCore` (`:745-753`) — one fold, two haircut tables.

## Runtime / artifact evidence

Seed-1 probe printed all buckets: opening cash 10,000,000c, machinery 17,800,000c, structures 9,992,382c, infrastructure sub-bucket 665,000c, terminal machinery 1,953,295c; totals reconcile to 35,181,000c and 15,075,711c.

## Verdict

**WORKS — buckets map to owned assets and both bases share the fold. The symbol is source-only, not an agent-facing API.**

## Fix

Export `collectRawSums` if it is intended as a public read, otherwise cite it as internal in docs.

