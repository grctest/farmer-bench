# Error-model consistency — code-quality audit (analysis only)

This folder audits FarmBench's runtime error contract against the typed taxonomy
and closed tool-result-code model documented in
[`lat.md/error-model.md`](../../lat.md/error-model.md),
[`lat.md/core-primitives.md`](../../lat.md/core-primitives.md),
[`lat.md/tool-domains.md`](../../lat.md/tool-domains.md),
[`lat.md/public-api.md`](../../lat.md/public-api.md), and
[`lat.md/design-decisions.md#Compile-time strictness`](../../lat.md/design-decisions.md).
It follows the six-step "trace the error loop" loop in
`code-quality-prompts/14-error-model-consistency.md` and records exact,
symbol-level **PROPOSED** changes.

**This is a READ-ONLY audit.** No source file, test, config, `lat.md/`, README,
CONTRIBUTING, plan, deferred, or generated file was changed — not one line.
Every spec instruction that says "apply", "replace", "route", "normalize",
"narrow", or "add a test" is recorded as a proposal in
[findings-and-fixes.md](findings-and-fixes.md) with file, symbol, concrete fix,
and evidence. Implementation is a separate, explicit operator request.

## Scope and method

- Read the non-test design docs first (spec section 1): all non-test
  `lat.md/*.md`, plus `README.md` and `CONTRIBUTING.md`. Excluded `plans/`,
  `deferred/`, `lat.md/tests/**`, and `lat.md/.cache/**`.
- Verified every section-4 authority against source: `ERROR_CODES`,
  `FarmBenchError`, `FarmBenchValidationError`, `ToolInputError`, `HarnessError`,
  `errorMessage`, `harnessFaultFrom`, `appendHarnessFault`, `MAX_HARNESS_FAULTS`
  (`src/farmbench/core/errors.ts`); `CANONICAL_TOOL_ERROR_CODES`,
  `TOOL_RESULT_CODES`, `ToolResultCode`, `requireToolResultCode`,
  `canonicalToolCode`, `classifyToolError` (`src/farmbench/tools/tool-codes.ts`);
  `ToolInvocationResult`, `toolStatusForCode`
  (`src/farmbench/tools/registry-types.ts`); `ProviderError`,
  `classifyProviderError` (`src/farmbench/providers/types.ts`);
  `withFallbackWarnings`, `recordFallbackWarning`
  (`src/farmbench/core/fallback-warnings.ts`).
- Inventoried raw throws, string result codes, and caught-value casts across
  `src/farmbench/` (counts and representative sites in step 1).
- Ran two **read-only, fixed-seed (`seed 1`) dispatcher probes** (temp files
  under `/tmp/opencode/`, nothing written into the repo) to confirm the observed
  error family for malformed agent arguments. No live model provider was
  invoked.
- Ran read-only validation: `bun run types`, `bun run lint`, `bun run arch`,
  `bun run check`, the error-model unit tests and tool-boundary suite, and
  `lat check`. See [step-6-validation.md](step-6-validation.md).

## Verdict

**The typed taxonomy is well-defined, but it is not enforced at the handler
boundary.** The audit found one behavior-level defect with direct scoring
impact and several contract/normalization drifts:

1. **Critical** — agent-controlled `RangeError`/`TypeError` thrown from tool
   handlers (e.g. `oxygenPct: "not-a-number"`) are classified as
   `HARNESS_ERROR`, recorded as harness faults, and flip the whole attempt to
   `agent_failure / harness_error`. A duplicate tool returns `VALIDATION_ERROR`
   for the same bad argument. This is precisely the failure the taxonomy exists
   to prevent.
2. **High** — `canonicalToolCode` is dead code; the dispatcher emits legacy
   codes verbatim, contradicting the documented "normalize legacy aliases into
   one canonical code set".
3. **High/Medium** — five `(error as Error).message` casts bypass the single
   audited `errorMessage` extractor, plus a duplicate local extractor in
   `scheduler.ts` and ~34 inline duplications elsewhere.
4. **Medium** — stale `classifyToolError` doc comment, an unbounded harness
   fault message despite the "bounded message/stack" contract, and a vacuous
   `CanonicalToolErrorCode | string` return type.

Baseline validation: `types` **PASS**, `lint` **PASS** (295 warnings, 0 errors),
`arch` **PASS**, `errors.test.ts` **PASS** (4/0), `boundary.test.ts` **PASS**
(14/0). Full `bun run check` is **BLOCKED** at the file-size step by an
environment-level `git` "dubious ownership" error; `lat check` is **BLOCKED**
because the `lat` CLI is not installed and the MCP tool returns only
`Check failed`. Neither failure was caused or "fixed" by this audit.

## Document index

| Step | Document | One-line status |
|---|---|---|
| 1. Inventory throws and codes | [step-1-inventory.md](step-1-inventory.md) | 116 raw `Error` throws, 24 `RangeError`/`TypeError` throws in tools, 5 caught-value casts, 149 `catch` blocks; result codes spread across one generated union. |
| 2. Classify | [step-2-classify.md](step-2-classify.md) | Five families mapped to owners; agent-input throws currently land in the harness family — the central defect. |
| 3. Normalize messages | [step-3-normalize-messages.md](step-3-normalize-messages.md) | `errorMessage` is correct but underused: 5 casts + 1 duplicate helper + ~34 inline duplications; fault message unbounded. |
| 4. Canonical codes | [step-4-canonical-codes.md](step-4-canonical-codes.md) | `requireToolResultCode` works; `canonicalToolCode` has no production caller and its return type collapses to `string`. |
| 5. Preserve fallbacks | [step-5-preserve-fallbacks.md](step-5-preserve-fallbacks.md) | Fallback warnings and bounded harness faults are intact — no fix required. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | types/lint/arch/focused tests PASS; full `check` and `lat check` blocked by environment. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol PROPOSED changes and evidence. |

## Deliverable rule reminder

Documentation only. Do **not** apply `findings-and-fixes.md` to source without a
separate operator request. All "fixes" are proposals, not edits.
