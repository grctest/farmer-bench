# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified for the engine entry points; committed-artifact for pricing detail.
- Paid breaks in the chain: `src/farmbench/engine/livestock-health.ts#recordTreatment` (withdrawal), `src/farmbench/engine/drying.ts#dryGrainLot` (wet clock, grade), `src/farmbench/engine/machinery.ts#repairMachine` (condition), `src/farmbench/engine/water-rights.ts` `repair_burst_pipe` path (burst stamp + cost marker), `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `src/farmbench/engine/community.ts` neighbour remediation through standing.
- Once-only: `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` ledger once-key.
- Residual damage remains: repaired machine keeps lower condition, withdrawal keeps the sale blocked, cleaned sprayer does not clear another machine's field contamination (committed-artifact, `lat.md/crop-operations.md`).
