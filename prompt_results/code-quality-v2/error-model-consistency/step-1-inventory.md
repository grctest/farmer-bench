# Step 1 — Inventory throws and codes

Read-only inventory of every error-raising and code-emitting site relevant to the
taxonomy. All line numbers are from the current tree.

## 1.1 Authoritative definitions

| Symbol | Location | State |
|---|---|---|
| `ERROR_CODES`, `ErrorCode`, `ERROR_MESSAGES` | `src/farmbench/core/errors.ts:18-104` | Present, 39 codes (incl. `BATCH_TOO_LARGE`) |
| `FarmBenchError` | `src/farmbench/core/errors.ts:114-134` | Present |
| `FarmBenchValidationError` | `src/farmbench/core/errors.ts:137-146` | Present, fixes code to `VALIDATION_ERROR` |
| `ToolInputError` | `src/farmbench/core/errors.ts:149-157` | Present — agent-input signal |
| `HarnessError` | `src/farmbench/core/errors.ts:206-216` | Present, `'HARNESS_ERROR'` |
| `HarnessFault`, `MAX_HARNESS_FAULTS`, `MAX_HARNESS_FAULT_MESSAGE_CHARS` | `src/farmbench/core/errors.ts:159-170` | Present; message cap is new |
| `errorMessage` | `src/farmbench/core/errors.ts:178-180` | Present, single canonical extractor |
| `harnessFaultFrom`, `appendHarnessFault` | `src/farmbench/core/errors.ts:183-203` | Present, bounded |
| `CANONICAL_TOOL_ERROR_CODES`, `TOOL_RESULT_CODES`, `ToolResultCode` | `src/farmbench/tools/tool-codes.ts:31-59,138-492` | Present, 10 canonical / ~350 handler codes |
| `BOUNDARY_RESULT_CODES`, `DOMAIN_REJECTION_CODES`, `HARNESS_FAULT_CODES` | `src/farmbench/tools/tool-codes.ts:73-89,501-564` | Present |
| `LEGACY_TOOL_CODE_ALIASES` | `src/farmbench/tools/tool-codes.ts:62-70` | Present, 5 aliases |
| `requireToolResultCode`, `canonicalToolCode`, `classifyToolError` | `src/farmbench/tools/tool-codes.ts:605-610,621-626,665-679` | Present |
| `ToolInvocationResult`, `toolStatusForCode` | `src/farmbench/tools/registry-types.ts:21-27,332-350` | Present, loose→closed seam |
| `ProviderError`, `classifyProviderError` | `src/farmbench/providers/types.ts:56-79,132-216` | Present, separate taxonomy |
| `withFallbackWarnings`, `recordFallbackWarning` | `src/farmbench/core/fallback-warnings.ts:16-26` | Present |

## 1.2 Raw throws in `src/farmbench/tools/**`

No raw string throws (`throw '…'`) exist anywhere in `src/`. No bare
`throw new Error(...)` exists in `tools/` except the internal
`src/farmbench/tools/registry/info-value.ts:23`
(`information-economy tool ${name} is not registered`).

**Agent-controlled throws now converted to `ToolInputError`:**

| File:line | Symbol / action | Before → after |
|---|---|---|
| `tools/registry/infrastructure.ts:49,53` | `assertBinEntryInput` | `RangeError` → `ToolInputError` |
| `tools/registry/storage.ts:292` | `prep_bin` / `baited` | `RangeError` → `ToolInputError` |
| `tools/registry/storage.ts:849` | `estimate` / `maxMoisturePct` | `RangeError` → `ToolInputError` |
| `tools/registry/storage.ts:860` | wet-holding estimate | `RangeError` → `ToolInputError` |
| `tools/registry/info-economy.ts:177` | `parseMarketingPlanCrops` | `TypeError` → `ToolInputError` |
| `tools/registry-types.ts:142,156` | `requiredStringArg`, `requiredNumberArg` | `ToolInputError` at boundary |

**Remaining raw `RangeError`/`TypeError` (18 sites) — all derived-state /
internal-invariant, not direct agent input:**

- `tools/tool-codes.ts:607` — `requireToolResultCode` unregistered-code guard (deliberate fault).
- `tools/registry-work-orders.ts:1458` — proposal not persisted.
- `tools/registry/manure.ts:196,579` — invalid lookup index.
- `tools/registry/compliance.ts:122,137` — derived fee / retention-year safe-integer checks (`feeCents` comes from catalog constants + state, not an argument).
- `tools/registry/field-work.ts:680` — `soil_test` requires run seed supplied by dispatcher context.
- `tools/registry/field-work-advisory.ts:224` — unreachable guard after `lastProgressTick !== null` filter.
- `tools/registry/observe.ts:1340` — catalog crop missing base price.
- `tools/registry/storage.ts:266,704,926,937,943,953,1097,1205` — derived capacity / moisture invariants.
- `tools/livestock/registry-livestock-sales.ts:1169` — herd index out of range.

`throw new FarmBenchError(...)` has **zero** production occurrences; the
`FarmBenchError` branch at `tool-codes.ts:673-675` is documented as retained for
typed errors from any layer, including public consumers
(`public/core.ts:27-30` exports the classes).

## 1.3 Caught-value extraction

- **Zero** `(error as Error).message` casts remain in `src/` (previous five at
  `disaster-aid.ts`, `operations.ts`, `infrastructure.ts` are migrated to
  `errorMessage`; e.g. `infrastructure.ts:111,151,197`, `operations.ts:606`,
  `disaster-aid.ts:157`).
- **34 call sites** still inline
  `error instanceof Error ? error.message : String(error)` instead of calling
  `errorMessage`; see `step-3-normalize-messages.md` for the full list.
- `scheduler.ts`'s former `errorMessageFrom` duplicate is gone; it now imports
  `errorMessage` (`tools/registry/scheduler.ts:2`) and uses it at `:1047`.

## 1.4 Result-code emission

- Dispatcher `envelope()` (`runner/dispatcher.ts:584-619`) narrows with
  `requireToolResultCode(code)` at `:597` and emits the **raw** code; it does
  not call `canonicalToolCode`.
- `invokeToolCore` catch block (`runner/dispatcher.ts:1390-1407`) classifies,
  faults only when `classified.harness`, and returns a rejection envelope.
- Unregistered handler codes fail closed (`runner/dispatcher.ts:1408-1419`) to
  `HARNESS_ERROR` plus a fault.
- Boundary validation short-circuits with `VALIDATION_ERROR`
  (`runner/dispatcher.ts:1156-1179`).
