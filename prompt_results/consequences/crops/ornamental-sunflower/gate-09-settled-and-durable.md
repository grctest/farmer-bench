# Gate 9 — Settled and durable (sunflower_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Florist demand settles once per crop/year/day (`settleFloristDemand`, `src/farmbench/engine/flower-enterprise.ts:470`); `flowerDemandRolloverSnapshot` (765) preserves history across rollover.
- Cull disposal posts once (`disposeFlowerLot`, 680).
- Standard postings use `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); cut completions are replay-safe (`assertFlowerCutRolloverReplay`, `src/farmbench/engine/crop-zones.ts:1110`).
- `HarvestSummaryRecord` keyed `fieldId:cropId:yearIndex` aggregates the three cuts and reconciles revenue/cost/net (`src/farmbench/engine/harvest-summary.ts`), asserted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).
- NAV via `computeNav` (`src/farmbench/engine/scoring.ts`); canonical hashing (`src/farmbench/core/canonical.ts`).

Evidence: source-verified.
