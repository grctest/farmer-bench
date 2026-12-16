# Gate 7 - Recoverable at real cost

**Verdict: PASS**

- Evidence class: source-verified.
- Reachable paid actions: drainage repair (`repair_tile` via `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`), burst-pipe repair (`src/farmbench/engine/water-rights.ts#clearBurstFromField` posts the outcome-derived cost), frost protection (`src/farmbench/engine/water-operations.ts#armFrostProtection`, 18,000 cents, capped survival gain 0.85), pivit service (`#servicePivot`), drainage outlet control (`#setDrainageOutlet`), replant (work orders), drying (`src/farmbench/engine/drying.ts#dryGrainLot`), cull (`src/farmbench/engine/livestock-value.ts#removeHeadAndValue`), perennial prune/remove (`src/farmbench/engine/perennial-blocks.ts#pruneBlock`, `#removeBlock`).
- Once-only: repair/pest/pipe markers via `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`/`#hasLedgerOnceKey`.
- Bounded gain: frost protection cannot exceed 0.85 survival; repairs restore part of condition; replant does not restore the missed window.
