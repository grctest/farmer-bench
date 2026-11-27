# Stage 2: Build and capital — freezing

**Verdict: Fully functional.**

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Finding |
|---|---|---|---|
| Profile is one row in `PROCESSING_LINES`; `MAX_PROCESSING_LINES=6` is also enforced in invariants | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES (44), #MAX_PROCESSING_LINES (277); src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState (864)` | source-verified | — |
| Exactly one registry entry for each tool; duplicate names rejected at construction | `src/farmbench/tools/registry.ts#TOOL_REGISTRY (578), #TOOL_BY_NAME (635-644)` | source-verified | — |
| Tool schemas are exported from provider-visible tools; placeholder tools are hidden | `src/farmbench/tools/registry.ts#providerVisibleTools (736), #exportToolSchemas (802)` | source-verified | — |
| State availability filters phase, `available`, prerequisite domain and livestock-only set | `src/farmbench/tools/registry.ts#availableToolsForState (714)` | source-verified | — |
| Dispatcher validates then normalizes then invokes the handler | `src/farmbench/runner/dispatcher.ts#invokeTool (832), #invokeToolCore (915), src/farmbench/tools/registry-types.ts#normalizeToolArgKeys (325)` | source-verified | — |
| Build charges capital from state and posts one ledger entry | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine:518-574` | source-verified | CF1 |
| Per-kind idempotence guard precedes the ledger post | `src/farmbench/engine/value-added-processing.ts:512-514 (`ALREADY_INSTALLED`)` | source-verified | CF1 |
| Failed build posts nothing | `All guards return before `postLedgerEntry` (508-520)` | source-verified | CF1 |
| Line is NAV-bearing | `Structure with `resaleValueCents=capitalCents` (539-546); `computeNav` structures bucket (scoring.ts:559-565)` | source-verified | — |

## Complete trace

- **Public tool:** `build_processing_line` (reg-value-added-processing.ts:22-39); `kind` alias `lineKind`.
- **Handler:** Validates kind -> `buildProcessingLine(state, kind, state.clock)`.
- **Engine mutation:** Appends `StructureState` + `ProcessingLineState`; debits equipment, credits cash.
- **Scheduler / Night:** Build is synchronous; no scheduler dependency.
- **Persisted state / invariants:** `extendedSystems.valueAdded.lines`, `structures`, `ledger`, `finance.cashCents`; <=6 cap enforced.
- **Ledger / NAV:** Capital debited once; structure priced once by `computeNav`.

## Findings raised in this stage

- CF1

## Regression proposals

- **Positive:** One build posts one capital entry and one NAV-bearing structure; a repeat is refused without a post.
- **Negative:** With cash below capital, `INSUFFICIENT_FUNDS` returns unchanged state and no structure/ledger row.
