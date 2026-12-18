# Stage 2 — Build and capital

Verdict: **Pass** for the build path itself; recovery after build is broken (High F-02, detailed in stage 8). All claims **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | One `build_processing_line` tool (field_work, M/A/E) | source-verified | `registry/value-added-processing.ts#valueAddedToolEntries :85-107` |
| Reachable | Cash ≥ 3,200,000¢, fewer than 6 lines, no existing canning line; no hidden prerequisite | source-verified | `value-added-processing.ts#buildProcessingLine :744-757` |
| Executed | Idempotence guard precedes every write; one balanced ledger posting | source-verified | `buildProcessingLine :749-775` |
| Effective | Charges exactly `PROCESSING_LINES.canning.capitalCents` (3,200,000¢) from state cash | source-verified | `buildProcessingLine :755-757`, `:759-793` |
| Settled/durable | NAV-bearing structure with `resaleValueCents = capitalCents`, `condition: 100`, capacity 240 kg/day | source-verified | `buildProcessingLine :776-783`; `engine/scoring.ts#computeNav :790-803` |
| Observable | `get_value_added_status` publishes line id, capacity, resale and `auctionSettlement(resaleValueCents)` | source-verified | `registry/value-added-processing.ts:210-234` |
| Recoverable | **Advertised release path is a phantom tool**; `sell_structure` refuses a live line and names `decommission_processing_line`, which is not registered | source-verified | `registry/structures.ts#structureInUse :73-84`, handler `:218-230`; `value-added-processing.ts#decommissionProcessingLine :836-883` (no callers) |
| Repeatable | Second season keeps line and structure; no year reset | source-verified | `ValueAddedState :668-678`; no `valueAdded` reset writer outside `value-added-processing.ts` |

## Complete trace

- **Public tool/action and exact schema.** `build_processing_line`, action `build_processing_line`, domain `field_work`, phase `M/A/E` (`registry/value-added-processing.ts:87-95`). Handler reads `kind` or alias `lineKind` through `stringArgAny` (`:97`) and echoes a bad kind as `UNKNOWN_PRODUCT` (`:98-100`). Provider schema is the generated closed fallback (`registry.ts#exportToolSchemas :1178-1186`); `kind` is admitted by the shared vocabulary (`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS :1199-1257`).
- **Registration / availability predicate.** Single entry at order 144.2; admitted by `isAgentAdmitted` (no placeholder/`agentSafe:false`), phase-gated to M/A/E by `isToolAvailableInPhase`, and kept by `availableToolsForState` — it is not in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1041-1078`).
- **Handler.** `registry/value-added-processing.ts:95-105`: validates the line id with `isProcessingLineId` (`value-added-processing.ts:547-550`), delegates to `buildProcessingLine(state, kind, state.clock)`, and returns the engine result unchanged on failure (original `state`, no ledger write).
- **Engine mutation.** `buildProcessingLine` (`value-added-processing.ts:739-813`): (1) `UNKNOWN_PRODUCT` for an unregistered kind; (2) `ALREADY_INSTALLED` if any owned line has the same kind — **before** ledger posting; (3) `RECORD_CAP_EXCEEDED` at `MAX_PROCESSING_LINES = 6`; (4) `INSUFFICIENT_FUNDS` below 3,200,000¢. Success posts `equipment` debit / `cash` credit for 3,200,000¢ (`:759-775`), appends a structure with id `VAL-canning-<year>-<day>-<n>` (`:758`, `:776-783`), recomputes `finance.cashCents` from the ledger (`:790-793`), and appends the line to `extendedSystems.valueAdded.lines` (`:794-809`). A failed build returns the caller's `state` object untouched — no cash, structure, line or ledger change.
- **Scheduler/Night caller.** None; build is a synchronous tool mutation. Night structure wear runs through `engine/finance/structure-wear-night.ts#structuresWearNight` (`lat.md/finance-night.md#Lifecycle and structure wear`) and the invariant hub checks structure ids each tick (`state/invariants.ts#assertUniqueIds :1370-1373`).
- **Persisted state and invariants.** `ProcessingLineState` (`:552-558`) in `ValueAddedState.lines` (`:668-678`); structure in `state.structures`; `assertValueAddedState` caps lines at 6 and checks unique line ids and valid kinds (`state/invariants-extra.ts:961-980`), called from `assertStateInvariants :158`.
- **Observation/alert.** `get_value_added_status` (`:210-234`) and `valueAddedObservation` (`observe-alerts.ts:2323-2341`) publish capacity, resale basis and auction settlement; no expiry notice applies to an idle line.
- **Ledger/NAV settlement.** Capital is debited to `equipment` and credited to `cash`; NAV counts the structure once at `resaleValueCents` (`scoring.ts:790-803`) while cash falls by the same amount, so NAV is unchanged by the purchase itself. `computeNav` inventory and structure buckets are asset sums (`:771-803`); `assertNavBreakdownReconciles` keeps parts equal to the whole.

## Failure paths (source-verified)

- Repeat build → `ALREADY_INSTALLED` before any posting (`buildProcessingLine :749-751`) — resolves historical CF1.
- Six-line cap → `RECORD_CAP_EXCEEDED` before posting (`:752-754`).
- Insufficient cash → `INSUFFICIENT_FUNDS` before posting (`:755-757`).
- Phantom recovery → `sell_structure` returns `PRECONDITION_FAILED` with `enablingTool: 'decommission_processing_line'` (`registry/structures.ts:77-84`, `:218-230`); no registered tool with that name exists, so the line's structure cannot be sold or replaced through the public surface (High F-02). The underlying `decommissionProcessingLine` helper has no live caller and would also risk a duplicate structure id if wired, because it retains the structure row (`value-added-processing.ts:831-883`) while `buildProcessingLine` derives a new id from `lines.length + 1` (`:758`).

## Limits

- No runtime probe; a failed-build/retry path was read, not executed.
- Prior-audit CF1–CF5 resolutions are **historical**; current source re-verification is recorded in `findings-and-fixes.md#Resolved since prior audit`.
