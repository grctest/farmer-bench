# Step 1 — Inventory throws, codes, and caught-value casts

This step inventories every error-raising and error-normalization construct in
`src/farmbench/` using read-only greps. Counts are reproducible from the
repository root; representative sites are cited with real line numbers. The
goal is a complete map, not a judgment — classification happens in step 2.

## 1.1 Raw throws

| Construct | Count (src/farmbench) | Notes |
|---|---:|---|
| `throw new Error(...)` | 116 | Mostly internal invariants (persistence, season, validity, runner, CLI). Taxonomy (`core/errors.ts:4-12`) explicitly allows bare `Error` for "internal invariants that are never user input". |
| `throw new TypeError(...)` / `throw new RangeError(...)` | 2,311 across `src/`; **24 inside `src/farmbench/tools/`** | The tool-local subset is the error-model risk: several are on agent-controlled fields. |
| `throw new FarmBenchError(...)` | 0 | No production site throws the base typed error; the `classifyToolError` branch at `tool-codes.ts:584-586` is effectively dead. |
| `throw new FarmBenchValidationError(...)` | 2 | `catalog/validate.ts:48`, `engine/credit.ts:190`. |
| `throw new ToolInputError(...)` | 2 | Both in `tools/registry-types.ts:142,156` (`requiredStringArg`, `requiredNumberArg`). |
| `throw new HarnessError(...)` | 1 | `season/attempt.ts:480`. |
| Provider errors | 3 | `providers/openrouter.ts:88,95` construct `NOT_CONFIGURED`; `classifyProviderError` constructs the rest. |

### Agent-controlled `RangeError`/`TypeError` in tool handlers (high-signal subset)

These throw on values an agent supplies; all are classified `HARNESS_ERROR` by
the current dispatcher (see step 2):

| Site | Symbol / field |
|---|---|
| `tools/registry/infrastructure.ts:48` | `assertBinEntryInput` — `oxygenPct` must be finite |
| `tools/registry/infrastructure.ts:52` | `assertBinEntryInput` — `crustedGrain`/`harnessUsed`/`standbyObserver` booleans |
| `tools/registry/storage.ts:290` | `manage_storage` `prep_bin` — `baited` must be a boolean |
| `tools/registry/storage.ts:847` | `store_grain` — `maxMoisturePct` must be finite |
| `tools/registry/storage.ts:858` | `store_grain` — wet-holding needs `cropId`, finite `moisturePct`, `temperatureC` |
| `tools/registry/info-economy.ts:174` | `crops or targets must be a non-empty array` |

The remaining 18 tool-local throws are derived-state/internal-invariant checks
(e.g. `storage.ts:924,935,941,951`, `compliance.ts:122,137`,
`manure.ts:183,566`, `observe.ts:1343`, `tool-codes.ts:531`) and are legitimate
harness-fault candidates by the documented convention.

## 1.2 Result codes

- `CANONICAL_TOOL_ERROR_CODES` (`tools/tool-codes.ts:23-34`): 10 canonical codes
  (`VALIDATION_ERROR`, `NOT_FOUND`, `PHASE_NOT_ALLOWED`, `PRACTICE_BEFORE_APPROVAL`,
  `PROGRAM_CONFLICT`, `PRECONDITION_FAILED`, `POND_NOT_STOCKED`,
  `INSUFFICIENT_CASH`, `INVENTORY_SHORT`, `HARNESS_ERROR`).
- `BOUNDARY_RESULT_CODES` (`tool-codes.ts:65-80`): 14 dispatcher-side codes.
- `TOOL_RESULT_CODES` (`tool-codes.ts:86-428`): the large generated handler-code
  inventory (hundreds of literals).
- `DOMAIN_REJECTION_CODES` (`tool-codes.ts:437-489`): 52 codes that surface as
  `rejected`, not harness faults.
- `ERROR_CODES` (`core/errors.ts:14-54`): 40 stable protocol codes.
- `ToolResultCode` (`tool-codes.ts:47-51`) is the closed union of all four.
- `registry-wide throw sweep` (`tests/unit/tools/boundary.test.ts:185-209`) and
  `result-code inventory` (`:214-229`) verify that literal `code: '...'` values
  in `tools/**` are registered. They do **not** assert the error family or the
  harness flag for those codes.

## 1.3 Caught values and normalization

- `catch` blocks in `src/farmbench/`: **149**.
- Casts `(error as Error).message`: **5** — `tools/registry/disaster-aid.ts:93`,
  `tools/registry/operations.ts:603`, `tools/registry/infrastructure.ts:110,150,196`.
- Duplicate local extractor `errorMessageFrom`: 1 — `tools/registry/scheduler.ts:1086-1088`
  (used at `:967`).
- `errorMessage` (`core/errors.ts:171-173`) imports/usages: correct in
  `tool-codes.ts:4,577`, `engine/marketing-contracts.ts`, `engine/scheduler/index.ts`,
  and ~40 handler catch sites (full list in step 3), but absent from the 5 cast
  sites and from `classifyProviderError`.
- Inline `error instanceof Error ? error.message : String(error)` duplications:
  ~34, concentrated in `providers/session.ts`, `cli/commands/*`, `validity/*`,
  `season/*`, `engine/crop-zone-commit.ts:211,303,365,397`, and
  `providers/types.ts:133-135`.

## 1.4 Harness-fault and fallback plumbing

- `harnessErrors: HarnessFault[]` on `ToolSession` (`runner/dispatcher.ts:274`,
  initialized `:431`), appended only through `pushHarnessError`
  (`:872-878` → `appendHarnessFault` → `harnessFaultFrom`), hence bounded by
  `MAX_HARNESS_FAULTS = 32` (`core/errors.ts:163,190-196`).
- `harnessErrors` are copied into provider/session results
  (`providers/session.ts:302-304`) and attempt manifests
  (`season/attempt.ts:577-579`); any non-empty list forces
  `result('agent_failure', 'harness_error')` (`providers/session.ts:947-948`).
- `withFallbackWarnings` (`core/fallback-warnings.ts:16-21`) scopes warnings in
  `season/attempt.ts:343-354`; `recordFallbackWarning` (`:24-26`) is called from
  `engine/crop-operations.ts:608`, `engine/compliance.ts:260`,
  `engine/spatial/grid-tick.ts:848`.

## 1.5 Fixed-seed probes (read-only)

With `seed 1`, `manage_storage` malformed arguments produced:

| Args | Result code | Status | Harness fault recorded |
|---|---|---|---|
| `{action:'enter_bin', oxygenPct:'not-a-number'}` | `HARNESS_ERROR` | `error` | yes — `RangeError` at `infrastructure.ts:48` via `storage.ts:381` |
| `{action:'prep_bin', baited:'yes'}` (valid bin) | `HARNESS_ERROR` | `error` | yes — `RangeError` at `storage.ts:290` |
| `{action:'estimate', temperatureC:'hot', …}` | `HARNESS_ERROR` | `error` | yes — `RangeError` at `storage.ts:858` |
| Duplicate tool `bin_entry` with same bad `oxygenPct` | `VALIDATION_ERROR` | `rejected` | no — handled at `operations.ts:462-474` |

The probes were run from `/tmp/opencode/` and created no files inside the repo.
