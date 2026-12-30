# Stage 2 — Build and capital

## Verdict

Pass (source-verified). `build_processing_line` exposes the canning kind, charges 3,200,000¢ from state, adds one NAV-bearing structure, refuses a duplicate kind before any posting, and refuses an unaffordable build without mutating state.

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default `buildStartingState` opening (10,000,000¢ cash), 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `build_processing_line` (phase `M/A/E`, domain `field_work`; provider schema retains `kind` and `lineKind` from the recorded fallback surface; aliases are `kind` / `lineKind`) | `valueAddedToolEntries`, order 144.2; no prerequisite; admitted M/A/E | `build_processing_line` | `buildProcessingLine` | None (synchronous tool call) | Appends `valueAdded.lines` and a `structures` row sharing the line id | `get_value_added_status` returns the line and resale value | Debits `structures` 3,200,000¢, credits `cash`; `finance.cashCents = accountBalanceCents(ledger, 'cash')`; structure `resaleValueCents = 3,200,000` counted by `computeNav` | `src/farmbench/tools/registry/value-added-processing.ts:94-112`; `src/farmbench/engine/value-added-processing.ts:785-892` | source-verified | Pass |
| Reachable | `build_processing_line` | Cash must be >= 3,200,000¢; checked before posting | `buildProcessingLine` | Returns `INSUFFICIENT_FUNDS` without state change when cash is short | n/a | Default opening has 10,000,000¢ cash | n/a | No ledger entry on refusal | `value-added-processing.ts:806-808` | source-verified | Pass |
| Idempotence | Duplicate kind | One owned line per kind | `buildProcessingLine` | Rejects `ALREADY_INSTALLED` before computing id or posting | n/a | No second structure and no second line | `get_value_added_status` shows one line | No ledger entry | `value-added-processing.ts:795-800` | source-verified | Pass |
| Cap and uniqueness | Six-line cap; high-water id | `lines.length >= MAX_PROCESSING_LINES`; `lineHighWater` | `buildProcessingLine` | Rejects `RECORD_CAP_EXCEEDED`; id `VAL-<kind>-<year>-<day>-<seq>` | `assertValueAddedState` validates ids, kinds, caps | `lineHighWater` persists and is retained across decommission/rebuild | `valueAddedObservation.maxLines` | No posting on refuse | `value-added-processing.ts:293-295, 811-827, 848-880`; `invariants-extra.ts:1030-1110` | source-verified | Pass |
| NAV-bearing | Structure row | Added to `state.structures` with the line id | `buildProcessingLine` | `structures` array plus `valueAdded.lines` | `computeNav` is the scoring/NAV authority and is called by `state/nav.ts#navFor`, `facade.ts`, and finance/lending checks | `computeNav` sums `structures`; structure has `resaleValueCents = capitalCents` | Status reports `resaleValueCents` and auction settlement | Holding basis counts the 3.2m structure; forced basis applies the standard structures haircut | `src/farmbench/engine/scoring.ts:884-894, 1141-1210` | source-verified | Pass |

## Trace narrative

- The handler resolves `kind`/`lineKind`, rejects unknown ids with `UNKNOWN_PRODUCT`, and delegates to `buildProcessingLine`.
- `buildProcessingLine` runs four guards before any state change: profile lookup, per-kind duplicate check, six-line record cap, and cash sufficiency.
- On success it allocates a monotonically increasing line id, posts `structures` debit / `cash` credit, and writes the line both to `extendedSystems.valueAdded.lines` and `state.structures`. Both records share the line id so `sell_structure` and the line-occupancy check cannot disagree.
- The structure's `resaleValueCents` equals the full capital; `computeNav` includes it in the structure bucket once, with no separate value-added asset bucket, so NAV cannot double count.
- A failed guard returns the original `state` object unchanged.

## Findings and open questions

- F-09 (Low) applies here only in the schema/required-args sense: an empty call returns `UNKNOWN_PRODUCT` from the handler rather than a boundary validation error, and the generated description does not disclose the six-line cap. The build/capital logic itself is correct.
