# Gate 9 — Settled and durable (cut_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Florist demand settles once per crop/year/day (`settleFloristDemand`, `src/farmbench/engine/flower-enterprise.ts:470`), with `flowerDemandRolloverSnapshot` (765) preserving history across rollover.
- Cull disposal posts `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` once (`disposeFlowerLot`, 680).
- Standard postings use `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); cut completions are keyed so replay cannot double-post bunches or revenue (`assertFlowerCutRolloverReplay`, `src/farmbench/engine/crop-zones.ts:1110`).
- `HarvestSummaryRecord` keyed `fieldId:cropId:yearIndex` aggregates multiple cuts and reconciles revenue/cost/net (`src/farmbench/engine/harvest-summary.ts`), asserted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- NAV via `computeNav` (`src/farmbench/engine/scoring.ts`); canonical hashing (`src/farmbench/core/canonical.ts`).

Evidence: source-verified.
