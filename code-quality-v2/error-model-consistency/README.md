# Error-model consistency — read-only audit (code-quality-v2)

Original, source-verified audit of FarmBench's error taxonomy against the current
tree. This folder is under `code-quality-v2/error-model-consistency/` per operator
override; **no repository file was modified**. Every fix below is a text-only
proposal for a later implementation request.

## Scope

- Target: one typed error taxonomy — `FarmBenchError` family, closed
  `ToolResultCode` union, single `errorMessage` extractor, canonical codes,
  preserved fallback warnings, bounded harness faults.
- Method: read-only tracing with Read/Grep/Glob plus `lat.md` docs. **No
  command-based validation was run** (see `step-6-validation.md`).
- Design docs read: `lat.md/error-model.md`, `lat.md/core-primitives.md`,
  `lat.md/design-decisions.md`, `lat.md/tool-domains.md`, `lat.md/public-api.md`,
  `README.md`, `CONTRIBUTING.md` (plus the broader root doc inventory).
- Prior `code-quality/error-model-consistency/` was consulted only as a light
  cross-check; all findings here were re-derived from fresh reads of current code.

## Files

| File | Contents |
|---|---|
| `findings-and-fixes.md` | Severity-ranked findings, exact file/symbol fixes, evidence, in-scope vs out-of-scope blockers |
| `step-1-inventory.md` | Step 3.1 — throws, string codes, caught-value casts |
| `step-2-classify.md` | Step 3.2 — family assignment and classification seams |
| `step-3-normalize-messages.md` | Step 3.3 — `errorMessage`, harness-fault bounds, duplication |
| `step-4-canonical-codes.md` | Step 3.4 — canonical codes and dispatcher narrowing |
| `step-5-preserve-fallbacks.md` | Step 3.5 — fallback warning paths |
| `step-6-validation.md` | Step 3.6 — validation posture (intentionally skipped) |

## Headline result

The previously reported Critical gap (agent-input `RangeError`/`TypeError`
scored as harness faults) is **fixed in current code**: the agent-controlled
handlers now throw `ToolInputError`, and `classifyToolError` routes it to
`VALIDATION_ERROR` with `harness: false`. The message bound is also fixed. The
largest remaining gap is that **34 call sites still re-implement the
`unknown`→`string` extraction** that `errorMessage` is documented to be the
single audited source for, including on the attempt-classification path.
