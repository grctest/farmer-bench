# Id-uniqueness farmer

Audit of FarmBench under one lens: uniqueness across the twelve id collections
plus machine/operator ids holds even after sell/re-buy pivots that reuse array
lengths. Evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime status: **not re-probed** (no
dispatcher probe was authorized); findings are source-verified.

## Overall verdict

**Partially functional -> Partially functional** (unchanged; enhancement pass re-derived both findings). The core collections and the sell/re-buy pivots that
matter most are protected by high-water allocators and by the hub's uniqueness
sweep, and the same-tick notice collision is fixed. The hub's cross-cutting sweep
does not cover the extended id collections, and many of those still mint ids from
`array.length + 1`, so a pruned-and-rebuilt extended collection can recycle an id
outside the hub's check.

Technical result: core id uniqueness is live and enforced; extended collections
have a Medium coverage gap. Economic result: not assessed at runtime.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

See `findings-and-fixes.md`.

## Enhancement pass

- F-ID-01 corrected: the sweep list still ends at core + leases + labour (`src/farmbench/engine/state/invariants.ts:1253-1340`), and additional `length + 1` minting sites exist (`compliance.ts:920`, `nutrient-timing.ts:578`, `operations-log.ts:225`).
- F-ID-02 confirmed at `src/farmbench/core/ids.ts:198-203` and `src/farmbench/engine/animal-enterprises.ts:1176-1180`; fix improved with the missing persisted pond high-water.
- Counts: **1 confirmed / 1 corrected / 0 invalidated / 0 new**. Runtime not re-probed.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Baseline snapshot](stage-2-baseline-snapshot.md)
3. [Sell pivot](stage-3-sell-pivot.md)
4. [Re-buy pivot](stage-4-rebuy-pivot.md)
5. [Notice path](stage-5-notice-path.md)
6. [Cross-collection check](stage-6-cross-collection.md)
7. [Per-tick invariant](stage-7-per-tick-invariant.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

## Primary sources

- `lat.md/core-primitives.md#Identifiers`, `lat.md/invariants.md#Invariant hub`,
  `lat.md/state-seams.md#Catalog references`.
- `src/farmbench/core/ids.ts#uniqueNoticeId`, `#nextSequenceNumber`,
  `#nextSequenceAfter`, `#stableNoticeId`.
- `src/farmbench/engine/state/invariants.ts#assertUniqueIds` (`1253-1340`).
- `src/farmbench/engine/apiary-gates.ts#allocateColonyId`.
- `src/farmbench/engine/scheduler/work-orders.ts:57-65`.

## What was not done

No `bun test`, no check chain, no model provider, no lat CLI, no dispatcher
probe, no 365-day season harness.
