# Stage 06 — Guards and limits

## Promise

`validateToolArgs` enforces schema shape, ignored-argument policy and `MAX_ARGS_BYTES`, with the documented guard order; `isTerminatedCallBlocked` blocks terminated-run writes.

## Observed

- `src/farmbench/runner/limits.ts#MAX_ARGS_BYTES = 65536`.
- `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` allows `reflect` and `settle_insolvency`, blocks `readOnly === false`, and allows read-only/`get_` tools.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` checks numeric boundary/integer issues first, then dry-run capability, strict-schema gate, schema validity, and then unsupported-argument policy; it returns structured `issues`/`unsupportedArgs`.
- `src/farmbench/runner/dispatcher.ts` enforces the documented first-match guard chain and checks `argsBytes > MAX_ARGS_BYTES` at line 1404.

Probe:
```
unknown guard false UNKNOWN_TOOL
validate nonfinite false must be a finite number
```
A non-finite numeric argument was rejected by `validateToolArgs` before schema/handler execution; an unknown tool was rejected by the dispatcher guard with `UNKNOWN_TOOL`.

## Verdict

**Works.** The guard chain, limits and structured validation are live. Tested invalid inputs are rejected, not silently accepted.

## Fix

No fix needed. Add a focused test for `isTerminatedCallBlocked` on a `readOnly:false` `get_*` tool to pin the documented precedence.
