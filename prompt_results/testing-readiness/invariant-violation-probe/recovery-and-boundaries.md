# Recovery, attribution, and numeric boundaries

Docs: `lat.md/error-model.md#Validation boundaries`, `#Harness faults`; `lat.md/tools.md#Dispatcher sessions`; `lat.md/core-primitives.md#Money and rounding`, `#Units`.
Source: `src/farmbench/runner/dispatcher.ts`, `tools/tool-codes.ts#classifyToolError`, `core/money.ts`, `core/units.ts`, `core/fallback-warnings.ts`.

## Observed (source-verified)

### Attribution when a handler returns invalid state

The dispatcher validates every mutation result (dispatcher.ts:1618-1639). On failure it returns a rejected envelope:

- code `VALIDATION_ERROR`,
- data `{ tool, reason: 'INVARIANT_VIOLATION', message }`,
- the session keeps its prior state and hash (`nextRun` is only assigned after all checks).

So a bad mutation is attributed to the tool that produced it and never half-commits in a single call.

### Session recovery

A rejected call does not end the session; the agent can retry with corrected arguments. Rejections of a read-only tool in reflection do not consume the exit budget (`rejectedToolEnvelope` exemption). The 3-strike lock only escalates after three identical failures and clears next phase.

### Batch caveat

`invokeBatch` applies calls independently (see prompt 07). A later rejection does **not** undo an earlier accepted call, so "no half-applied mutation survives" is true per call but not per batch. This is by design since the changelog change, though the docs still say rollback.

### Money and units

- `Money` is a branded integer-cents value; `assertSafeInteger` rejects out-of-range values; `addSafeIntegers` checks both operands and the sum; `applyRatioHalfEven` re-asserts after rounding; `allocateMoney` uses largest remainder with index tie-breaks so splits sum exactly (runtime-probed: `[34,33,33]` for 100).
- `assertNonNegativeInteger` rejects negative or unsafe physical quantities; negative money remains valid.
- Unit conversions go through `CANONICAL_UNITS`, with exact acre/bushel/pound definitions and GDD Fahrenheit conversions that scale by 1.8 without adding 32.
- `assertFiniteNumber` normalizes `-0` to `0`, so a sign flip cannot change a canonical hash.

### Fallback warnings

`withFallbackWarnings` scopes an `AsyncLocalStorage` sink; `recordFallbackWarning` is a no-op outside that scope. A degraded path is disclosed in manifests rather than swallowed - but a unit caller that forgets to scope the sink drops the evidence (documented trade-off).

## Verdict

**Guarded** for single calls and numeric boundaries; **documented caveat** for batch-level atomicity.
