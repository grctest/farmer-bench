# Stage 2: Build and capital

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | `build_processing_line`, action `build_processing_line`, domain `field_work`, phase `M/A/E` | `tools/registry/value-added-processing.ts:86-107` |
| Reachable | Phase `M/A/E`; requires 9,000,000¢ cash; no livestock/domain prereq | `value-added-processing.ts:755-757`; `registry.ts#availableToolsForState:1054-1088` |
| Executed | Handler calls `buildProcessingLine`; guards precede ledger | `registry/value-added-processing.ts:95-105`; `engine:739-757` |
| Effective | Charges capital from state, appends a NAV-bearing structure with condition 100 and resale = capital | `engine:759-783` |
| Observable | Id and cost returned; status shows resale and auction settlement | `engine:811`; `registry/value-added-processing.ts:210-232` |
| Settled | Balanced `equipment`/`cash` ledger pair; `cashCents = accountBalanceCents(ledger,'cash')` | `engine:759-775,790-793` |
| Repeatable | `ALREADY_INSTALLED` before posting; six-line cap `RECORD_CAP_EXCEEDED` | `engine:749-754` |

## Complete trace

- **Public tool / action & schema:** `build_processing_line` (order 144.2, `field_work`, `M/A/E`); handler reads `kind`/`lineKind` via `stringArgAny` and rejects a non-line id with `UNKNOWN_PRODUCT` (`registry/value-added-processing.ts:96-100`). No caller money/price key is read.
- **Registration & availability:** one entry in `valueAddedToolEntries` (`:86-107`), no placeholder, in `TOOL_REGISTRY`; `availableToolsForState` admits it in `M/A/E` with no prerequisite domain.
- **Handler:** `const result = buildProcessingLine(state, kind, state.clock)`, returns `result.state` on `ok` else the original state with `result.code` (`:101-105`). A failed build therefore commits no mutation.
- **Engine mutation:** `buildProcessingLine` (`:739-813`) — guard order: unknown kind → `UNKNOWN_PRODUCT` (`:744-745`); repeat kind → `ALREADY_INSTALLED` (`:749-751`); `lines.length >= 6` → `RECORD_CAP_EXCEEDED` (`:752-754`); cash < 9,000,000 → `INSUFFICIENT_FUNDS` (`:755-757`). All guards precede the ledger. It posts `equipment` debit / `cash` credit for 9,000,000¢ (`:759-775`), creates `StructureState { id: VAL-${kind}-${year}-${day}-${n}, capacity: 120, capacityUnit: 'kg/day', condition: 100, resaleValueCents: 9_000_000 }` (`:776-783`), appends it to `state.structures`, appends `ProcessingLineState` to `extendedSystems.valueAdded.lines`, and recomputes cash from the ledger (`:784-812`).
- **Scheduler / Night caller:** none — synchronous tool mutation; Night structure wear runs via `finance-night` (`structuresWearNight`) but does not create the line.
- **Persisted state & invariants:** `structures[]` id uniqueness asserted (`state/invariants.ts:1370-1373`); `assertValueAddedState` caps lines and validates ids (`invariants-extra.ts:958-980`). `valueAddedLineForStructure` ties the structure to the line so `sell_structure` sees it as occupancy (`:567-574`).
- **Observation / alert:** `get_value_added_status` returns `label`, `capacityKgPerDay`, `resaleValueCents`, `resaleSettlement: auctionSettlement(...)` per line (`registry/value-added-processing.ts:210-232`).
- **Ledger / NAV settlement:** `computeNav` prices structures via `structureNavBasisCents` from `resaleValueCents`/condition (`engine/scoring.ts:790-796`), so the build converts cash into a single NAV bucket without double counting.
- **Exact source symbol:** `src/farmbench/engine/value-added-processing.ts#buildProcessingLine`, `#valueAddedLineForStructure`.

## Notes

- CF1/CF2 from the prior audit are confirmed resolved: the `ALREADY_INSTALLED` guard precedes the ledger (`:749-751` vs `:759`), and a failed build returns the original state object.
- The structure's only advertised salvage path is broken — see **F-01 (High)** in `findings-and-fixes.md` (`structures.ts#structureInUse:73-84` points to an unregistered `decommission_processing_line`). That is a recovery defect, not a build-path defect, so this stage stays Pass.
- `decommissionProcessingLine` (`:836-883`) retains the structure row; its id scheme `lines.length + 1` (`:758`) is also the collision hazard noted in F-01's fix.
