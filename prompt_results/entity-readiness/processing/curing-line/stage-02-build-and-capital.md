# Stage 2 — Build and capital

## Verdict

Pass (source-verified). `buildProcessingLine` charges 6,800,000¢ from state, appends a NAV-bearing structure with the same id, refuses a repeat with `ALREADY_INSTALLED` before posting, and every failure path returns the original state.

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `build_processing_line` (phase `M/A/E`, domain `field_work`; schema carries `kind`/`lineKind`, `lineId`, `action`, `dry_run`) | `valueAddedToolEntries` order 144.2; no prerequisite, always provider-visible | `build_processing_line` | `buildProcessingLine(state, kind, clock)` | synchronous (no WorkOrder/Night step) | appends `valueAdded.lines[]`; appends `structures[]` with `id`, `capacity: 90`, `capacityUnit: 'kg/day'`, `condition: 100`, `resaleValueCents: 6_800_000` | `get_value_added_status` and `valueAddedObservation` list the line | debit `structures`, credit `cash` 6,800,000 | `src/farmbench/tools/registry/value-added-processing.ts:94-115`; `src/farmbench/engine/value-added-processing.ts:785-881` | source-verified | Pass |
| Idempotence | repeat `build_processing_line kind=curing` | n/a | handler then engine | one-line-per-kind guard | n/a | returns `ALREADY_INSTALLED` before any ledger write or array append | n/a | no posting | `value-added-processing.ts:791-797` | source-verified | Pass |
| Cap | 7th distinct line | n/a | n/a | `lines.length >= MAX_PROCESSING_LINES` | n/a | `RECORD_CAP_EXCEEDED`, state unchanged | `maxLines` 6 | no posting | `value-added-processing.ts:293, 801-803` | source-verified | Pass |
| Cash gate | cash < 6,800,000¢ | n/a | n/a | `INSUFFICIENT_FUNDS` before ledger | n/a | state unchanged | n/a | no posting | `value-added-processing.ts:804-806` | source-verified | Pass |
| NAV | `computeNav` | n/a | n/a | structure added; line shares the same id | n/a | `structures` bucket counts `resaleValueCents` at condition 100 exactly once; `valueAdded.lines` is not a NAV bucket | `get_nav_breakdown` reconciles | build move is NAV-neutral (structures +6.8M, cash −6.8M) | `src/farmbench/engine/scoring.ts:884-895` | source-verified | Pass |
| Structure sale guard | `sell_structure` on the line id | markets/operations registry | `structures.ts` in-use check | refuses while a live line shares the id and names `decommission_processing_line` | n/a | state unchanged | n/a | n/a | `src/farmbench/tools/registry/structures.ts:82-100`; `value-added-processing.ts:572-580` | source-verified | Pass |
| Boundary validation | empty `{}` call | `REQUIRED_TOOL_ARGS` has no entry for `build_processing_line` | handler returns `UNKNOWN_PRODUCT` | none | n/a | state unchanged | n/a | none | `src/farmbench/tools/registry.ts:505-628` | source-verified | **F-09 (Low)** |

## Trace narrative

1. The handler resolves `kind`/`lineKind` via `stringArgAny` and rejects an unknown id with `UNKNOWN_PRODUCT` before touching state.
2. `buildProcessingLine` checks the kind exists, then the per-kind `ALREADY_INSTALLED` guard, then the six-line cap, then cash. All four return before any mutation.
3. It allocates `VAL-curing-<year>-<day>-<n>` using `lineHighWater` so a later rebuild cannot reuse an id a structure or batch still remembers.
4. It posts one ledger entry: debit `structures`, credit `cash` for `profile.capitalCents`, then sets `finance.cashCents = accountBalanceCents(ledger, 'cash')`.
5. It appends a `StructureState` whose `resaleValueCents` equals the capital and shares the line id, and records `installedYearIndex`/`installedDay`.
6. `collectRawSums` prices structures from `structureNavBasisCents`; there is no second value-added line bucket, so NAV counts the line once. `sell_structure` refuses the structure while the line exists and points at `decommission_processing_line`.

## Findings

- F-09 (Low): required arguments are not enforced at the dispatch boundary.

