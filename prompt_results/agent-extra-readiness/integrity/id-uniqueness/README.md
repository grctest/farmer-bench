# Id-uniqueness farmer audit

Agentic-readiness audit of FarmBench through one lens: **uniqueness across the twelve id collections plus machine/operator ids holds even after sell/re-buy pivots that reuse array lengths**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules, so findings cite file/symbol pairs with live-caller chains rather than observed runs.

## Overall verdict

**Partially functional.** Within-collection uniqueness is enforced at every validated tick by `src/farmbench/engine/state/invariants.ts#assertUniqueIds` (`invariants.ts:1261-1348`), and several allocators use persisted high-water marks so pruning cannot recycle ids (`workOrderIdSequence` checked at `:1310-1316`; apiary `apiaryColonyHighWater` checked at `invariants-livestock.ts:437-447`; equipment loan sequence at `machinery.ts:222-244`). The gap is the sell/re-buy pivot itself: machine, field and herd allocators scan only the live array, so selling the highest id frees it for reuse while stale references elsewhere in state still point at the old entity - and the hub sweep neither resolves those references nor covers every documented id namespace.

Counts: **Critical 0, High 0, Medium 4, Low 1** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2. Baseline snapshot | [02-baseline-snapshot.md](02-baseline-snapshot.md) | Source-only; runtime not re-probed |
| 3. Sell pivot | [03-sell-pivot.md](03-sell-pivot.md) | Ids freed (`I-01`, `I-02`) |
| 4. Re-buy pivot | [04-rebuy-pivot.md](04-rebuy-pivot.md) | Recycled ids (`I-01`, `I-02`) |
| 5. Notice path | [05-notice-path.md](05-notice-path.md) | Functional (`I-05`) |
| 6. Cross-collection check | [06-cross-collection-check.md](06-cross-collection-check.md) | Incomplete sweep (`I-04`) |
| 7. Per-tick invariant | [07-per-tick-invariant.md](07-per-tick-invariant.md) | Functional for checked lists |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Crypto-backed; runtime not re-probed |

Method and limits: [verification.md](verification.md).

## Key facts (source-verified)

- `core/ids.ts#ID_PREFIXES` fixes twelve run-local prefixes (`ids.ts:6-19`): F, M, I, W, H, L, B, P, C, WO, POL, DOC.
- `assertUniqueIds` (`invariants.ts:1261-1348`) checks parcels, machines, term loans, structures, inventory lots, herds, apiary colonies, events, obligations, notices, scheduled items, work orders, fields, leases, leased parcels/fields, labour workers, and bound machine/attachment/operator ids - a different, overlapping set from the documented twelve.
- `nextSequenceNumber` (`ids.ts:116-134`) takes one past the highest *live* id, not a persisted high-water mark; its doc comment says it "never reuses a sequence after an entity is removed", which holds only while some higher id remains.
