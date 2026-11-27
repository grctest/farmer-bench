# Findings and fixes — error-model consistency (code-quality-v2)

Read-only, source-verified audit of the current error loop. Every finding below
was re-derived from fresh reads of `src/`, `tests/`, and the design docs; the
prior `code-quality/error-model-consistency/` report was used only as a light
cross-check. **No repository file was modified.** Every "fix" is a text-only
proposal for a separate implementation request. No command-based validation was
run (see `step-6-validation.md`).

## Summary table — in-scope findings

| ID | Severity | Finding | Evidence anchor |
|---|---|---|---|
| F-01 | **High** | 34 call sites re-implement the `unknown`→`string` extraction instead of the single audited `errorMessage`, including on the attempt-classification path | `core/errors.ts:172-180`; `season/attempt.ts:109,202` |
| F-02 | **Medium** | `lat.md/error-model.md:15` still claims legacy codes are normalized on the wire; source and dispatcher now say/preserve the opposite | `lat.md/error-model.md:15` vs `tool-codes.ts:10-18`, `dispatcher.ts:597` |
| F-03 | **Medium** | The 2,048-char message bound covers `HarnessFault` only; attempt-level harness messages remain unbounded and are persisted | `core/errors.ts:170,184` vs `season/attempt.ts:109,202`, `season/orchestration.ts:377` |
| F-04 | **Low** | Public API exports the error classes but not `errorMessage`/`HarnessFault`, leaving public consumers to duplicate the extractor | `public/core.ts:23-31` vs `core/errors.ts:159-203` |
| F-05 | **Low** | `canonicalToolCode` return type collapses to `string` (now intentional and documented) | `tool-codes.ts:621-626`, `boundary.test.ts:381` |
| F-06 | **Info** | `errorMessage` doc block still says to "keep identical to the extraction in `classifyToolError`", which no longer duplicates it | `core/errors.ts:175-176` vs `tool-codes.ts:666` |
| F-07 | **Info (verified working)** | Prior Critical/High gaps are fixed: agent-input throws typed, casts removed, classification/fallback/status/provider seams intact | see detail below |

---

## F-01 — High — the single-audited-extractor invariant is violated at 34 sites

- **Location / symbols:** inline `error instanceof Error ? error.message : String(error)` at `src/farmbench/season/attempt.ts:109` (`AttemptHarnessFailure` constructor) and `:202` (`recordHarnessFailure`); `src/farmbench/season/orchestration.ts:290,377,531`; `src/farmbench/season/cli.ts:234,244,262`; `src/farmbench/providers/types.ts:139` (`classifyProviderError`); `src/farmbench/providers/ollama.ts:197`; `src/farmbench/providers/session.ts:284,401,442,452,639,695,713`; `src/farmbench/engine/compliance.ts:290`; `src/farmbench/engine/crop-operations.ts:611`; `src/farmbench/engine/crop-zone-commit.ts:282,374,481,515`; `src/farmbench/engine/spatial/grid-tick.ts:1000`; `src/farmbench/tools/registry/field-work.ts:889`; `src/farmbench/cli.ts:243`; `src/farmbench/cli/commands/verify-run.ts:32`; `src/farmbench/cli/commands/timeline.ts:58`; `src/farmbench/validity/nightly-harness.ts:217`, `validity/methodology.ts:177,201`, `validity/metamorphic.ts:244`, `validity/engine-exploits.ts:65`, `validity/capabilities.ts:151`.
- **Evidence:** `src/farmbench/core/errors.ts:172-180` defines `errorMessage` as "the single audited `unknown`-to-`string` conversion used by harness fault records, tool-error classification, and tool handler rejections"; `lat.md/design-decisions.md:61-65` makes the same claim. A source-wide grep finds 35 occurrences of that exact ternary: one canonical definition (`core/errors.ts:179`) and 34 call sites. `classifyToolError` already uses the helper (`tool-codes.ts:666`), and the former five `(error as Error).message` casts are gone — the duplication has simply moved into remaining inline copies.
- **Effect:** future fixes to the audited extractor (e.g. F-03's cap, special-casing thrown `null`/objects) do not reach these sites. Provider/tool/attempt messages can diverge in edge cases, and the documented "one extractor" contract is false. The attempt/provider sites are the most important because they feed failure classification and persisted manifests.
- **Proposed fix (text only):**
  1. `season/attempt.ts`: import `errorMessage` from `../core/errors.ts`; at `:109` replace `cause instanceof Error ? cause.message : String(cause)` with `errorMessage(cause)`; at `:202` replace `error instanceof Error ? error.message : String(error)` with `errorMessage(error)` (or the capped form in F-03).
  2. `season/orchestration.ts:377,531,290`, `season/cli.ts:234,244,262`, `cli.ts:243`, `cli/commands/verify-run.ts:32`, `cli/commands/timeline.ts:58`, all `validity/*` sites listed above: import and call `errorMessage`.
  3. `providers/types.ts:139`: before `redactProviderText(error instanceof Error ? error.message : String(error))` → after `redactProviderText(errorMessage(error))`; keep redaction after extraction. Then migrate `providers/ollama.ts:197` and `providers/session.ts:284,401,442,452,639,695,713`.
  4. Engine/tool sites `engine/compliance.ts:290`, `engine/crop-operations.ts:611`, `engine/crop-zone-commit.ts:282,374,481,515`, `engine/spatial/grid-tick.ts:1000`, `tools/registry/field-work.ts:889`: same replacement; warning/fallback behavior unchanged.
  5. Add a grep/check guard that fails new inline `instanceof Error ? … : String(...)` copies in `src/farmbench/` (pattern after the existing code-inventory test at `tests/unit/tools/boundary.test.ts:289-315`).
- **Verification proposed:** existing tests `tests/unit/core/errors.test.ts:83-89` and `tests/unit/tools/boundary.test.ts:116-141` already pin non-`Error` normalization for the canonical path; add one stubbed-non-`Error`-throw assertion per migrated seam. No behavior change for current `Error` throws.

---

## F-02 — Medium — documentation contradicts the wire contract

- **Location / symbols:** `lat.md/error-model.md:13-19` (heading "Tool result codes"), `lat.md/tool-domains.md:19-23` ("Result codes"), `src/farmbench/tools/tool-codes.ts:10-18` (module doc block), `src/farmbench/runner/dispatcher.ts:584-619` (`envelope`).
- **Evidence:** `lat.md/error-model.md:15` reads "Tool results normalize legacy aliases into one canonical code set." The current source doc at `tool-codes.ts:14-17` reads "Legacy codes stay on the wire for agent-visible stability; canonical codes are a consumer-branching vocabulary, and `canonicalToolCode` is an opt-in helper — the dispatcher never rewrites an emitted code." `envelope()` returns `code: requireToolResultCode(code)` (`dispatcher.ts:597`) with no canonicalization call. Tests pin legacy wire codes: `tests/unit/tools/boundary.test.ts:231,238` expect `UNKNOWN_WORK_ORDER`; `:154-157` and `:337-348` show `canonicalToolCode` is opt-in and leaves unlisted codes unchanged.
- **Effect:** a consumer or implementer reading `lat.md/error-model.md` will expect canonical codes at the agent boundary and may branch incorrectly; the documented single vocabulary exists only as an opt-in consumer view.
- **Proposed fix (text only, no code behavior change):** rewrite `lat.md/error-model.md:13-19` to say that handler codes are emitted as-is, `CANONICAL_TOOL_ERROR_CODES` is the consumer-branching vocabulary, and `canonicalToolCode` normalizes aliases on demand; align the "Result codes" paragraph at `lat.md/tool-domains.md:19-23` with the same statement. Keep `requireToolResultCode` (`tool-codes.ts:605-610`) described as the single narrowing seam and the fail-closed branch (`dispatcher.ts:1408-1419`) unchanged. Do not change `envelope()` — that would alter agent-visible codes and violate the scope guardrail.

---

## F-03 — Medium — harness-fault message bound does not cover attempt-level records

- **Location / symbols:** `src/farmbench/core/errors.ts:169-170,183-194` (`MAX_HARNESS_FAULT_MESSAGE_CHARS`, `harnessFaultFrom`) vs `src/farmbench/season/attempt.ts:96-120` (`AttemptHarnessFailure`), `:194-202` (`recordHarnessFailure`), `:642-644` (manifest persistence), `src/farmbench/season/orchestration.ts:369-381` (progress record), `src/farmbench/season/manifests.ts:66`.
- **Evidence:** `harnessFaultFrom` caps `message` at 2,048 chars (`core/errors.ts:184`) and the cap is pinned at `tests/unit/core/errors.test.ts:69-72`. But `AttemptHarnessFailure` builds its message with an uncapped inline ternary (`season/attempt.ts:109-111`), `recordHarnessFailure` does the same (`:202`), and the orchestration progress record stores an uncapped message (`orchestration.ts:377`). These values reach persisted attempt manifests (`attempt.ts:642-644`). `lat.md/error-model.md:39-43` promises "a bounded message/stack" for harness faults generally.
- **Effect:** a single very long thrown string inflates persisted diagnostic evidence and bypasses the bound that was added for `HarnessFault`. This is a remaining gap between the bounded-records contract and the attempt-level record path.
- **Proposed fix (text only):**
  1. `season/attempt.ts:109`: before `cause instanceof Error ? cause.message : String(cause)` → after `errorMessage(cause).slice(0, MAX_HARNESS_FAULT_MESSAGE_CHARS)` (import both from `../core/errors.ts`).
  2. `season/attempt.ts:202`: before `error instanceof Error ? error.message : String(error)` → after `errorMessage(error).slice(0, MAX_HARNESS_FAULT_MESSAGE_CHARS)`.
  3. `season/orchestration.ts:377`: same capped expression.
  4. Add a unit test stubbing a very long thrown string and asserting the capped message length on both the fault record and the attempt manifest.
- **Guardrail:** only pathological messages change; normal messages are unaffected, and success/failure outcomes are untouched.

---

## F-04 — Low — public error API exposes classes but not the extractor/fault types

- **Location / symbols:** `src/farmbench/public/core.ts:23-31` vs `src/farmbench/core/errors.ts:159-203`.
- **Evidence:** the public core barrel exports `ErrorCode`, `FarmBenchErrorOptions`, `ERROR_CODES`, `ERROR_MESSAGES`, `FarmBenchError`, `FarmBenchValidationError`, `HarnessError`, and `ToolInputError` (`public/core.ts:23-31`), but omits `errorMessage`, `HarnessFault`, `harnessFaultFrom`, `appendHarnessFault`, and `MAX_HARNESS_FAULTS`. The design docs call `errorMessage` the shared audited extractor (`core/errors.ts:172-176`; `lat.md/design-decisions.md:61-65`) and `public-api.md:13-17` describes public tool envelopes intended for consumer narrowing.
- **Effect:** an external consumer using the public taxonomy has no canonical `unknown`→`string` helper and must duplicate the ternary — the same anti-pattern as F-01 — and cannot type a harness-fault field from the public surface.
- **Proposed fix (text only):** add `errorMessage`, `harnessFaultFrom`, `appendHarnessFault`, `MAX_HARNESS_FAULTS`, and `type HarnessFault` to the `core/errors.ts` export block in `public/core.ts:24-31`.
- **Dependency / blocker:** `api-manifest.json` pins generated runtime export names (`lat.md/public-api.md:11,17`), so applying this requires regenerating that artifact; see out-of-scope blockers.

---

## F-05 — Low — `canonicalToolCode` return type offers no canonical guarantee

- **Location / symbols:** `src/farmbench/tools/tool-codes.ts:612-626` (`canonicalToolCode`), `tests/unit/tools/boundary.test.ts:380-381`.
- **Evidence:** declared return type `CanonicalToolErrorCode | string` (`:621-623`) collapses to `string` because `CanonicalToolErrorCode` is a subtype of `string`; the compile-time assertion pins `toEqualTypeOf<string>()` (`boundary.test.ts:381`). The doc block (`:612-620`) now explicitly acknowledges this and directs callers needing a closed union to `requireToolResultCode`.
- **Effect:** none today (helper is opt-in and not wired into the dispatcher). It is a latent typing weakness only if a future change wires the helper into envelope construction.
- **Proposed fix (text only):** if F-02's wire contract were ever reversed, return a branded `LegacyToolCode` union with `CanonicalToolErrorCode` and add `isCanonicalToolErrorCode(code): code is CanonicalToolErrorCode`; otherwise leave as-is and keep the documenting comment. No change proposed under the current contract.

---

## F-06 — Info — stale sync note in `errorMessage` doc block

- **Location / symbols:** `src/farmbench/core/errors.ts:172-177` (`errorMessage` doc), `src/farmbench/tools/tool-codes.ts:665-666` (`classifyToolError`).
- **Evidence:** the doc says "Sync: keep identical to the extraction in `classifyToolError`; never cast a caught value to `Error` at a call site." `classifyToolError` now calls `errorMessage(error)` (`tool-codes.ts:666`), so there is no second extraction to keep identical.
- **Proposed fix (text only):** reword `core/errors.ts:175-176` to "Sync: call this from every `unknown`-to-message site; do not re-implement the ternary (see F-01 migration)." No behavior change.

---

## F-07 — Info — verified working (no fix required)

Fresh reads confirm these parts of the target state are in place:

- Agent-input throws are typed: `infrastructure.ts:49,53`, `storage.ts:292,849,860`, `info-economy.ts:177`, `registry-types.ts:142,156` throw `ToolInputError`; `classifyToolError` maps it to `VALIDATION_ERROR`/`harness:false` (`tool-codes.ts:670-672`); the regression probes pass as specifications at `tests/unit/tools/boundary.test.ts:172-196`.
- No caught-value `as Error` casts remain in `src/`; all five previously reported cast sites use `errorMessage` (e.g. `infrastructure.ts:111,151,197`, `operations.ts:606`, `disaster-aid.ts:157`).
- `requireToolResultCode` is the single dispatcher narrowing seam (`dispatcher.ts:597`); all handler literals are registered (`tool-codes.ts:138-492`; test `boundary.test.ts:289-306`); unregistered codes fail closed (`dispatcher.ts:1408-1419`).
- Harness faults are normalized, capped, and bounded (`core/errors.ts:159-203`), with faults appended only via `pushHarnessError` (`dispatcher.ts:871-878`) and never pushed directly.
- Fallback warnings are scoped at `season/attempt.ts:403-411` and recorded at `engine/crop-operations.ts:608`, `engine/compliance.ts:287`, `engine/spatial/grid-tick.ts:997`; none converted to hard failures (step 5).
- `toolStatusForCode` (`registry-types.ts:332-350`) keeps `ok`/`queued`/`partial`/`rejected`/`error` stable; only `HARNESS_ERROR` maps to `error`.
- `ProviderError`/`classifyProviderError` (`providers/types.ts:56-79,132-216`) keep transport/HTTP failures separate and preserve `retryable`/`retryAfterMs`.
- The prior Critical scoring-fidelity issue (bad tool argument → `agent_failure/harness_error` via `providers/session.ts:970-972`) is closed because input throws now take the `harness: false` branch.

## Recommended fix order (for a later implementation request)

1. **F-01** — centralize message extraction, starting with `season/*` and `providers/*` on the classification path; add the guard.
2. **F-03** — apply the 2,048-char bound to attempt-level harness messages as part of the same migration.
3. **F-02** — reconcile the docs with the established wire contract (docs-only).
4. **F-04** — export the extractor/fault types through `public/core.ts` with artifact regeneration sign-off.
5. **F-05, F-06** — no behavior change; keep documented.

---

## Out-of-scope blockers and constraints (not findings to implement here)

- **Operator hard rules:** this task is analysis-only; all fixes above are text. No source, test, config, `lat.md/`, README, CONTRIBUTING, generated file, or cache was touched.
- **No command-based validation:** `bun`, tests, benchmarks, and `lat check` were intentionally not run per the resource rule; there is no command output to attach.
- **`lat.md/` edits:** F-02's proposed doc changes live in `lat.md/`; this audit only describes them and does not apply them. `AGENTS.md` requires `lat check` after any real doc change in a later task.
- **Generated artifacts:** F-04 would change the generated public export surface; `api-manifest.json` and any golden/API artifacts would need regeneration. `README.md:50` and `CONTRIBUTING.md:30-32` require a `Golden-Update: true` trailer and `Comparability:` changelog note for golden changes. Operator sign-off is required.
- **Scoring fidelity:** any future change that reclassifies a handler throw (e.g. converting the remaining internal raw throws in step 1.2) changes agent-visible status and attempt failure class and needs explicit operator approval, per the scope guardrails (prompt §5).
- **Do-not-touch areas:** `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, and `agent-*` outputs were not inspected or modified.
