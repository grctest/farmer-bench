# Id-uniqueness farmer — agent-readiness audit

Lens: uniqueness across the twelve id collections plus machine/operator ids holds even after sell/re-buy pivots that reuse array lengths. Persona: an AI agent driving a fixed-seed season that sells and re-buys livestock and machines, snapshotting id sets at validated ticks.

**Verdict: READY-WITH-GAPS.** The branded id helpers allocate above the highest live id *and* every persisted reference, the hub checks uniqueness over the id collections at every validated tick, and the same-tick notice collision is fixed. But a family of ids is still minted from `array.length + 1`; when the backing array shrinks (settlement, retention), a suffix can be re-minted. The hub cannot see that because it only checks the current state.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Twelve prefixed kinds plus free-form entity ids; hub uniqueness. |
| 2 | Baseline snapshot | [02-baseline-snapshot.md](02-baseline-snapshot.md) | Opening ids are allocated monotonically. |
| 3 | Sell pivot | [03-sell-pivot.md](03-sell-pivot.md) | Selling removes entities, freeing suffixes and shrinking arrays. |
| 4 | Re-buy pivot | [04-re-buy-pivot.md](04-re-buy-pivot.md) | Field/machine allocators scan references; several other families use length. |
| 5 | Notice path | [05-notice-path.md](05-notice-path.md) | `uniqueNoticeId` suffixes against current notices; `stableNoticeId` for re-emission. |
| 6 | Cross-collection check | [06-cross-collection-check.md](06-cross-collection-check.md) | Hub enforces per-collection uniqueness. |
| 7 | Per-tick invariant | [07-per-tick-invariant.md](07-per-tick-invariant.md) | Runs at Night close, tool commits and persisted reads. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed pivot probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
