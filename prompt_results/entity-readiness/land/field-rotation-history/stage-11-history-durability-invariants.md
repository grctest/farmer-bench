# Stage 11 - History durability and invariants

**Stage question:** Does the zone-to-field merge keep both stores consistent, does one harvest record exactly one entry, and does `assertStateInvariants` reject an out-of-order or duplicated entry?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Merge takes the latest record per year from zone series, sorts and caps | `src/farmbench/engine/field-history.ts#withFieldZoneHistories` (604-645) | source-verified | confirmed |
| One entry per harvest through the once-per-crop-year writers | `#withFieldHistoryOncePerCropYear` (98-105); `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (154-172) | source-verified | confirmed |
| Invariants reject non-increasing years, duplicate years, empty crop ids, bad yields, and zone series over four | `src/farmbench/engine/state/invariants-extra.ts` (2150-2200) | source-verified | confirmed |
| Per-zone series are deduped by `cropId:yearIndex` on write | `#withFieldZoneHistories` (620-631) | source-verified | confirmed |
| Invariants run at state construction and each tick | `src/farmbench/engine/scenario.ts#buildStartingState` (827); `invariants.ts#assertStateInvariants` | source-verified | confirmed |

## Trace

Zone harvest → contributions → merge with per-year latest → sorted, capped series → invariant sweep validates order/uniqueness/caps at the next tick.

## Gaps

- None source-verified. The prompt's F-04/F-06 caveats are resolved in current source: the harvest mirror exists (`crop-zone-commit.ts:1104`) and zone series are capped/deduped by invariants.
