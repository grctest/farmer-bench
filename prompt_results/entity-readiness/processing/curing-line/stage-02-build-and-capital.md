# Stage 2 — Build and capital (`build_processing_line`)

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Gate | Result | Source symbol / line | Evidence class |
|---|---|---|---|
| Exposed | Pass — exactly one entry, `field_work`, phase `M/A/E` | `tools/registry/value-added-processing.ts:85-107` | source-verified |
| Reachable | Pass — no hidden state; needs cash ≥ 6,800,000¢, < 6 lines, not already installed | `value-added-processing.ts#buildProcessingLine` `:744-757` | source-verified |
| Executed | Pass — handler → engine → ledger posts synchronously | registry `:101-104`; engine `:759-812` | source-verified |
| Effective | Pass — charges exactly the profile capital and creates a NAV-bearing structure | `:759-783` | source-verified |
| Observable | Pass — status reports line label, capacity, resale and auction settlement | registry `:210-234` | source-verified |
| Recoverable | **Partial** — the disclosed capital-release tool is unregistered (F-02) | `tools/registry/structures.ts:73-83`, `:218-228`; `findTool` search | source-verified |
| Settled/durable | Pass — balanced equipment/cash posting; cash recomputed from ledger | `:759-775`, `:790-793` | source-verified |
| Repeatable | Pass with caveat — `ALREADY_INSTALLED` guard precedes posting; id uses `lines.length + 1` (folded into F-02 fix) | `:749-758` | source-verified |

**Verdict: Fully functional for build/capital posting; the capital-exit recovery path is tracked as F-02 (High) in the findings document.**

## Complete trace

- **Public tool/action + exact schema.** `build_processing_line` / `action: 'build_processing_line'`, domain `field_work`, phase `M/A/E` (`tools/registry/value-added-processing.ts:85-93`). Handler args: `kind` with alias `lineKind` (`stringArgAny`, `:97`); the generated schema admits both via the recorded per-tool key set in `input-schema-fallbacks.json` plus `COMMON_TOOL_ARG_KEYS`. No caller price/quantity key is read.
- **Registration and availability predicate.** One entry in `valueAddedToolEntries` at order `144.2`; `isAgentAdmitted` (registry `:962`) and `providerVisibleTools` (`:968`) make it provider-visible; `toolsForPhase` (`:1037`) admits it in M/A/E. No `available(state)` or `prerequisite` domain gate — an agent with cash and free line slots can call it directly.
- **Handler.** `invoke` (`registry:95-105`): invalid kind → `{state, code:'UNKNOWN_PRODUCT', data:{kind}}` with no mutation; valid kind → `buildProcessingLine(state, kind, state.clock)`; success returns `result.data`, failure returns the engine code unchanged with `{kind}`.
- **Engine mutation.** `buildProcessingLine` (`:739-813`): profile lookup; `ALREADY_INSTALLED` if `lines.some(line.kind === kind)` (`:749-751`); `RECORD_CAP_EXCEEDED` at `lines.length >= MAX_PROCESSING_LINES` (`:752-754`, cap 6 at `:288`); `INSUFFICIENT_FUNDS` if `cashCents < capitalCents` (`:755-757`). On success, `id = VAL-${kind}-${clock.yearIndex}-${clock.day}-${lines.length + 1}` (`:758`), `postLedgerEntry` debits `equipment` and credits `cash` for 6,800,000¢ (`:759-775`), and a `StructureState` is appended with `capacity = 90`, `capacityUnit = 'kg/day'`, `condition = 100`, `resaleValueCents = 6_800_000` (`:776-783`). The line record is appended to `extendedSystems.valueAdded.lines` with install stamps (`:794-809`); cash is recomputed via `accountBalanceCents(ledger,'cash')` (`:790-793`).
- **Scheduler/Night caller.** None — build is synchronous at the tool call. The structure is consumed by Night only indirectly through NAV/scoring.
- **Persisted state / invariants.** `state.structures[]` plus `valueAdded.lines[]`. `assertValueAddedState` (invariants-extra `:958-980`) enforces the six-line cap, valid `kind`, unique non-empty line ids; `assertStateInvariants` calls it (invariants `:100`, `:158`), and `runTick` runs the full hub by default (`tick.ts:116-118`, summary tier always at `:109`).
- **Observation / alert.** `get_value_added_status` maps each line to `{id, kind, label, capacityKgPerDay, usedTodayKg, resaleValueCents, resaleSettlement}` using `structureResaleValueAtCondition` and `auctionSettlement` (registry `:210-234`); `valueAddedObservation.lines` mirrors capacity/used/remaining (observe-alerts `:2323-2341`).
- **Ledger / NAV settlement.** Debit `equipment` / credit `cash`, exactly `capitalCents` (`:763-774`); `computeNav` counts `state.structures` via `structureNavBasisCents` in the `structures` bucket (scoring `:790-796`) and cash from `state.finance.cashCents` (`:839`), so the 6,800,000¢ appears once, not twice. A failed build returns the original `state` object (registry `:102-104`), so nothing posts.
- **Failure/recovery note.** `sell_structure` is registered (structures.ts `:187-196`) but refuses a line-backed structure with `PRECONDITION_FAILED` and `enablingTool: 'decommission_processing_line'` (`:73-83`, `:218-228`). No tool with that name exists in `src/`, and `decommissionProcessingLine` (value-added-processing `:836-883`) has zero live callers — see F-02. Runtime not re-probed.
