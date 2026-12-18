# Stage 2 — Build and capital (`build_processing_line`, butter)

Verdict: **Fully functional** (with lifecycle caveats recorded in F-09). All claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | One entry `tools/registry/value-added-processing.ts#build_processing_line` (order 144.2, `field_work`, `M/A/E`, `:85-107`); handler accepts `kind`/`lineKind` and validates with `isProcessingLineId` | source-verified |
| Reachable | Pass | Guards, in order: unknown kind → `UNKNOWN_PRODUCT`; already installed → `ALREADY_INSTALLED`; `lines.length >= MAX_PROCESSING_LINES(6)` → `RECORD_CAP_EXCEEDED`; `cash < 4_500_000` → `INSUFFICIENT_FUNDS` (`value-added-processing.ts#buildProcessingLine`, `:744-757`) | source-verified |
| Executed | Pass | Deterministic id `VAL-butter-<year>-<day>-<n>`; one balanced posting `equipment` debit / `cash` credit for exactly `capitalCents`; cash reset from `accountBalanceCents(ledger, 'cash')` (`:758-793`) | source-verified |
| Effective / NAV | Pass | Appends a `StructureState` with `resaleValueCents: profile.capitalCents`, `condition: 100`, `capacity: 180 kg/day`, and a `ProcessingLineState` with the same id (`:776-809`); `computeNav` prices `state.structures` once (`scoring.ts:790-796`) | source-verified |
| Failed build posts nothing | Pass | Every refusal returns before `postLedgerEntry`; `{state, code}` unchanged (`:745-757`) | source-verified |
| Idempotence guard | Pass (per kind) | Repeat of the same kind refused by `ALREADY_INSTALLED` ahead of the ledger write (`:749-751`) — **CF1 resolved** | source-verified |
| Observable | Pass | Result `{id, costCents}`; status discloses installed line, capacity and condition-scaled resale (`:210-234`) | source-verified |
| Recoverable caveat | Partial | `sell_structure` on a live line returns `PRECONDITION_FAILED` with `enablingTool: 'decommission_processing_line'` (`tools/registry/structures.ts#structureInUse`, `:77-83`), but no tool with that name is registered — F-09 | source-verified |

## Complete trace

- **Public tool / schema:** `build_processing_line` accepts `kind` (or `lineKind`). Both are expressible in the provider-facing fallback schema (`input-schema-fallbacks.ts#fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS`, which contains `kind`, `:1088`, `:1199-1407`). Price/capital overrides are not handler keys and are filtered by `REJECTED_PRICE_ARG_KEYS` (`:752-762`).
- **Registration / availability:** single entry, `field_work`, phases `M/A/E`, no `available` predicate.
- **Handler:** `tools/registry/value-added-processing.ts:95-105` → `buildProcessingLine(state, kind, state.clock)`.
- **Engine mutation:** ledger posting + structure append + valueAdded line append + cash recompute (`:759-809`).
- **Scheduler / Night:** none at build; the structure participates in `structuresWearNight` like other structures (docs `lat.md/finance-night.md#Lifecycle and structure wear`).
- **Persisted state / invariant:** `assertValueAddedState` caps lines at 6 and requires unique non-empty ids; structures are checked for id-based references (`invariants.ts:798-815`).
- **Observation / alert:** `get_value_added_status` and `valueAddedObservation` disclose capital basis, capacity and resale.
- **Ledger / NAV:** capital is offset cash↔equipment; NAV contribution is the NAV-bearing structure at full condition, so no capital is created or destroyed by the build itself.
- **Repeatability:** a second build is refused; a second build of a *different* kind is allowed up to the six-line cap. Building all six cheapest distinct kinds costs far more than opening cash (10,000,000¢, `engine/scenario.ts#STARTING_CASH_CENTS` `:82`), so the cap is reachable only with borrowing — source-verified, not runtime-probed.
