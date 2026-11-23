# Findings and fixes — error-model consistency

Severity-ranked findings from a source-verified, read-only audit of the error
loop. Every section-4 authority was opened in source and its callers traced
across `src/`; two fixed-seed (`seed 1`) dispatcher probes were run from
`/tmp/opencode/` to confirm the observed error family for malformed agent
arguments. No live model provider was invoked. Every "Fix" below is a
**PROPOSED** change, to be implemented only after a separate operator request.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Agent-controlled `RangeError`/`TypeError` in tool handlers are classified `HARNESS_ERROR`, recorded as harness faults, and flip the whole attempt to `agent_failure / harness_error`. A duplicate tool returns `VALIDATION_ERROR` for the same bad argument. | 1, 2, 5 |
| F-02 | **High** | `canonicalToolCode` is dead code; the dispatcher emits legacy codes verbatim, contradicting the documented "normalize legacy aliases into one canonical code set". | 1, 4 |
| F-03 | **High** | Five `(error as Error).message` casts bypass the single audited `errorMessage` extractor and can put `message: undefined` into envelopes. | 1, 3 |
| F-04 | **Medium** | `classifyToolError`'s doc block contradicts its implementation/tests, and its `FarmBenchError` branch has no production thrower — the documented family map drifts from reality. | 2, 3 |
| F-05 | **Medium** | Message normalization is duplicated (`errorMessageFrom` in `scheduler.ts`, `classifyProviderError`, four `crop-zone-commit.ts` catches, ~34 inline copies) instead of using `errorMessage`. | 3, 4 |
| F-06 | **Medium** | `HarnessFault.message` is unbounded despite the "bounded message/stack" contract; only the stack is truncated and only the list count is capped. | 3, 5 |
| F-07 | **Low** | `canonicalToolCode`'s return type `CanonicalToolErrorCode | string` collapses to `string`, offering no compile-time canonical guarantee. | 4 |
| F-08 | Info (works) | Bounded harness faults, intact fallback warnings, stable status mapping, separate provider taxonomy, fail-closed unknown-code handling, and a working `requireToolResultCode` seam. | all |

---

## F-01 — Critical — agent-input throws are scored as harness faults

- **Evidence:** `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1307-1336`) routes every handler exception through `classifyToolError` (`src/farmbench/tools/tool-codes.ts:576-590`). That function returns `HARNESS_ERROR`/`harness:true` for *all* `RangeError` and `TypeError` (`:587-589`) and only returns `VALIDATION_ERROR` for `FarmBenchValidationError`/`ToolInputError` (`:581-583`). At least six tool-handler throws are on agent-controlled fields: `tools/registry/infrastructure.ts:48,52` (`oxygenPct`/booleans in `assertBinEntryInput`), `tools/registry/storage.ts:290` (`baited`), `:847` (`maxMoisturePct`), `:858` (wet-holding args), and `tools/registry/info-economy.ts:174` (non-empty arrays). None of these tools declares a closed `validationInputSchema` (only one file in `tools/` does), so `validateToolArgs` (`runner/tool-validation.ts:39-71`) lets the bad value reach the handler. Fixed-seed `seed 1` probes: `{action:'enter_bin', oxygenPct:'not-a-number'}` → `HARNESS_ERROR`, `status:'error'`, `harness:true`, fault at `infrastructure.ts:48` via `storage.ts:381`; `{action:'prep_bin', baited:'yes'}` → `HARNESS_ERROR` via `storage.ts:290`; wet-holding `temperatureC:'hot'` → `HARNESS_ERROR` via `storage.ts:858`. The duplicate `bin_entry` tool (`operations.ts:454-474`) returns `VALIDATION_ERROR` with no fault for the same `oxygenPct`. Downstream, `providers/session.ts:947-948` converts any non-empty `harnessErrors` into `result('agent_failure','harness_error')`, and `season/attempt.ts:577-579` / `season/orchestration.ts:376` persist that failure class. `lat.md/error-model.md:3-5` states the taxonomy exists to prevent exactly this.
- **Effect:** a malformed tool argument changes the attempt from a scored model outcome to `agent_failure / harness_error`, distorting benchmark scores. The same malformed value gets two different families depending on which of two duplicate tools the agent calls.
- **Fix:** (1) In `assertBinEntryInput` (`infrastructure.ts:41-55`), replace the three `throw new RangeError(...)` (`:48,:52`) with `throw new ToolInputError(...)` importing `ToolInputError` from `../../core/errors.ts`; keep the same messages. (2) In `storage.ts`, replace `throw new RangeError('baited must be a boolean')` (`:290`), `'maxMoisturePct must be finite'` (`:847`), and the wet-holding `RangeError` (`:858`) with `ToolInputError` imports from `../../core/errors.ts`. (3) In `info-economy.ts:174`, replace the `TypeError` with `ToolInputError`. These route through the existing `FarmBenchValidationError` branch (`tool-codes.ts:581-583`) → `VALIDATION_ERROR`, `harness:false`, zero faults. (4) Leave genuine derived-state/internal-invariant throws (`storage.ts:264,702,924,935,941,951,1095,1203`, `compliance.ts:122,137`, etc.) as `Error`/`RangeError` so real programming faults still fail attempts. (5) Add regression tests asserting the three probed args yield `VALIDATION_ERROR`, `status:'rejected'`, and `session.harnessErrors.length === 0`. (6) Update `tests/unit/tools/boundary.test.ts:57-65` to state that `ToolInputError` is the agent-input signal and raw `TypeError`/`RangeError` remain harness faults. (7) Defense in depth: declare closed `validationInputSchema`s for `manage_storage`/`store_grain` so bad fields are rejected before the handler. **Guardrail note:** this intentionally changes the agent-visible `status` for these inputs from `error` to `rejected` and the attempt failure class from `harness_error` to a scored outcome; success/failure of the call itself is unchanged. Operator sign-off is required because this is a scoring-fidelity correction, not a pure refactor.

## F-02 — High — canonicalization helper is dead; legacy codes go on the wire

- **Evidence:** `canonicalToolCode` (`src/farmbench/tools/tool-codes.ts:537-543`) has no production caller — only its own definition, doc comment (`:17`), and `tests/unit/tools/boundary.test.ts:103-105,281`. The only dispatcher narrowing is `requireToolResultCode` (`dispatcher.ts:601`), which returns the raw string (`:529-534`). The boundary test pins legacy codes on the wire: `boundary.test.ts:154,161` expect `UNKNOWN_WORK_ORDER`, not a canonical code. `LEGACY_TOOL_CODE_ALIASES` (`tool-codes.ts:54-62`) maps five legacy codes to canonical ones but is never applied by `envelope()` (`dispatcher.ts:587-620`). `lat.md/error-model.md:15-17` and `lat.md/tool-domains.md:21-23` claim tool results "normalize legacy aliases into one canonical code set".
- **Effect:** consumers branching on `CANONICAL_TOOL_ERROR_CODES` will miss the legacy codes the dispatcher actually emits; the documented single canonical vocabulary does not exist at the agent boundary. Status is stable because `toolStatusForCode` (`registry-types.ts:305-323`) treats both forms as `rejected`.
- **Fix:** choose and document one contract. **Option A (behavioral):** in `envelope()` (`dispatcher.ts:587-620`), compute `const canonical = canonicalToolCode(code)` and return `code: requireToolResultCode(canonical)` while preserving the original under `data.legacyCode`; update `boundary.test.ts:154,161` and any golden/API-manifest artifacts and verify status mapping is unchanged. **Option B (docs-only, recommended under the stability guardrail):** keep raw codes on the wire, rewrite `lat.md/error-model.md:15-17` and `lat.md/tool-domains.md:21-23` to say canonical codes are a consumer-branching vocabulary rather than a wire-normalization step, and mark `canonicalToolCode` as an opt-in helper (or remove it if unused). Either way, keep `requireToolResultCode` as the single narrowing seam and the fail-closed unknown-code fallback (`dispatcher.ts:1337-1350`).

## F-03 — High — five caught-value casts bypass `errorMessage`

- **Evidence:** `(error as Error).message` appears at `src/farmbench/tools/registry/disaster-aid.ts:93`, `src/farmbench/tools/registry/operations.ts:603`, and `src/farmbench/tools/registry/infrastructure.ts:110,150,196`. `errorMessage` (`core/errors.ts:171-173`) is documented as the single audited `unknown`→`string` extractor (`core/errors.ts:165-170`; `lat.md/design-decisions.md:61-65`), and its unit test explicitly covers non-`Error` throws (`tests/unit/core/errors.test.ts:76-82`). A cast on a thrown string/`null` yields `undefined`, the exact failure `errorMessage` prevents.
- **Effect:** latent `data.message: undefined` in `VALIDATION_ERROR` / `PRECONDITION_FAILED` / `UNKNOWN_ID` envelopes if any helper throws a non-`Error`; a contract violation even while current helpers happen to throw `Error` subclasses.
- **Fix:** at all five sites import `errorMessage` from `../../core/errors.ts` and replace `(error as Error).message` with `errorMessage(error)`. Add a unit test that stubs a helper to throw a string and asserts the rejection envelope carries a string `message`. No behavior change for current `Error` throws.

## F-04 — Medium — classification documentation drifts from implementation

- **Evidence:** the doc block at `src/farmbench/tools/tool-codes.ts:568-575` says "RangeError/TypeError on agent-controlled input: VALIDATION_ERROR" and "FarmBenchError (domain rejection thrown by an engine helper): use its stable code", but the implementation maps all `RangeError`/`TypeError` to `HARNESS_ERROR` (`:587-589`) and the pinned test asserts that (`tests/unit/tools/boundary.test.ts:57-65`). A source-wide search finds **zero** `throw new FarmBenchError(...)` in `src/farmbench/`; the branch at `:584-586` has no production thrower. The throw-kind convention at `core/errors.ts:4-12` also calls bare `Error` the marker for "internal invariants", which conflicts with treating handler `RangeError` as an internal fault when it carries agent field names.
- **Effect:** an implementer reading the doc would expect agent-input throws to be validation errors and may rely on a `FarmBenchError` branch that never fires; the taxonomy's family map is inaccurate.
- **Fix:** rewrite the doc block at `tool-codes.ts:568-575` to match the implemented policy: `HarnessError`/unexpected `Error`/`RangeError`/`TypeError`/non-`Error` → `HARNESS_ERROR`; only `ToolInputError` (via `FarmBenchValidationError`) → `VALIDATION_ERROR`; `FarmBenchError` branch retained for typed errors thrown by any layer (including future/public consumers). If F-01 is applied, update this doc to describe the new `ToolInputError` convention at the same time. Reconcile `lat.md/error-model.md:7-11` so the "four families" prose names the actual production signal for agent input.

## F-05 — Medium — message extraction is duplicated outside the audited helper

- **Evidence:** `src/farmbench/tools/registry/scheduler.ts:1085-1088` defines `errorMessageFrom` — a byte-for-byte copy of `errorMessage` — used at `:967`. `src/farmbench/providers/types.ts:133-135` inlines `error instanceof Error ? error.message : String(error)` inside `classifyProviderError`. `src/farmbench/engine/crop-zone-commit.ts:211,303,365,397` inline the same ternary in four catch blocks that rethrow bare `Error` (`:210,302,364,396`). About 34 further inline copies exist in `providers/session.ts`, `cli/commands/*`, `validity/*`, and `season/*` (step 1.3).
- **Effect:** the "single audited extractor" invariant (`design-decisions.md:61-65`) is violated; future fixes to `errorMessage` (e.g. the F-06 message cap) would not reach these sites, and provider/tool messages could diverge in edge cases.
- **Fix:** import `errorMessage` in `scheduler.ts` and delete `errorMessageFrom` (`:1085-1088`), updating `:967`; import it in `providers/types.ts` and replace `:133-135`; import it in `engine/crop-zone-commit.ts` and replace the four inline ternaries at `:211,303,365,397`. Migrate the remaining inline copies incrementally, prioritizing `providers/session.ts` and `season/*`, which sit on the attempt-classification path. Add a grep-based check (or extend `scripts/` checks) that flags new `instanceof Error ? … : String(...)` duplicates in `src/farmbench/`.

## F-06 — Medium — harness fault message is not bounded

- **Evidence:** `HarnessFault` is documented as "Bounded, typed harness fault evidence" (`src/farmbench/core/errors.ts:155`) and `lat.md/error-model.md:43` promises "a bounded message/stack". `harnessFaultFrom` (`:176-187`) normalizes via `errorMessage` (`:177`) but truncates only `stack` at 1,024 chars (`:178-181`); `message` is stored unbounded. `appendHarnessFault` / `MAX_HARNESS_FAULTS = 32` (`:163,190-196`) bounds the *number* of faults, not each message. Faults are copied verbatim into attempt manifests (`season/attempt.ts:577-579`).
- **Effect:** a thrown very long string produces an oversized `HarnessFault.message` in persisted diagnostic evidence, defeating the bounded-records contract and inflating manifests.
- **Fix:** add a named constant (e.g. `MAX_HARNESS_FAULT_MESSAGE_CHARS = 2_048`) beside `MAX_HARNESS_FAULTS` (`core/errors.ts:163`) and apply `errorMessage(error).slice(0, MAX_HARNESS_FAULT_MESSAGE_CHARS)` in `harnessFaultFrom` (`:177`). Extend `tests/unit/core/errors.test.ts:60-74` with a long-string assertion. No behavior change except truncating pathological messages.

## F-07 — Low — `canonicalToolCode` return type is vacuous

- **Evidence:** `src/farmbench/tools/tool-codes.ts:537-539` declares
  `canonicalToolCode(code: string): CanonicalToolErrorCode | string`. Since
  `CanonicalToolErrorCode` is a subtype of `string`, the union simplifies to
  `string`; the `expectTypeOf` assertion at `tests/unit/tools/boundary.test.ts:281`
  only checks it is not `any`, not that the result is canonical.
- **Effect:** callers get no compile-time assurance that the returned code is canonical, so a future wiring of this helper into the dispatcher (F-02 Option A) would not be type-checked.
- **Fix:** if F-02 Option A is chosen, return a real narrowed type — e.g. define a branded `LegacyToolCode`, return `CanonicalToolErrorCode | LegacyToolCode`, and add an `isCanonicalToolErrorCode(code): code is CanonicalToolErrorCode` guard; otherwise keep the helper and document the wide return type explicitly. Add a compile-time `expectTypeOf(canonicalToolCode('X'))` assertion matching the chosen contract.

## F-08 — Info (verified working, no fix required)

- `requireToolResultCode` (`tool-codes.ts:529-534`) is the single dispatcher narrowing seam (`dispatcher.ts:601`); all 36 uppercase literal codes in `dispatcher.ts` are registered in `TOOL_RESULT_CODES`/`BOUNDARY_RESULT_CODES`, so it does not spuriously throw (stage 2.5).
- Unknown handler codes fail closed to `HARNESS_ERROR` plus a fault (`dispatcher.ts:1337-1350`); the registry-wide throw sweep and code inventory pass (`tests/unit/tools/boundary.test.ts:185-229`, 14/14 green).
- Harness faults are typed, normalized, and bounded through `harnessFaultFrom` → `appendHarnessFault` → `MAX_HARNESS_FAULTS = 32` (`core/errors.ts:156-196`; `dispatcher.ts:872-878`), with no direct pushes to `session.harnessErrors`.
- Fallback warnings are scoped at `season/attempt.ts:343-354` and recorded at `engine/crop-operations.ts:608`, `engine/compliance.ts:260`, `engine/spatial/grid-tick.ts:848`; none were converted to hard failures (stage 5).
- `toolStatusForCode` (`registry-types.ts:305-323`) keeps a stable `ok`/`queued`/`partial`/`rejected`/`error` mapping; harness-fault codes are the only ones mapped to `error`.
- `ProviderError` / `classifyProviderError` (`providers/types.ts:56-79,129-211`) keep transport/HTTP failures separate and preserve `retryable` and `retryAfterMs`.
- `errorMessage` correctly normalizes `Error` and non-`Error` throws (`core/errors.ts:171-173`; test `tests/unit/core/errors.test.ts:76-82`).

## Recommended fix order

1. **F-01** — route agent-input throws to `ToolInputError`/`VALIDATION_ERROR` so bad arguments stop failing attempts; update boundary tests (needs operator sign-off on the intended status change).
2. **F-02, F-07** — decide the canonical-code wire contract and align the helper's type, docs, and tests.
3. **F-03** — replace the five casts; this is low-risk and directly restores the audited-extractor invariant.
4. **F-04, F-05** — reload the family map and centralize message extraction (including the F-06 cap) across seams.
5. **F-06** — cap the fault message and pin it with a unit test.
6. **F-08** — no work; keep these paths covered by the existing boundary tests.
