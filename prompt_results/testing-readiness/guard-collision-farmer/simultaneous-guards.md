# Simultaneous guards

**Docs:** `lat.md/runner-internals.md#Guards, limits, and validation`, `lat.md/error-model.md#Error taxonomy`. **Source:** `runner/invoke-guards.ts:6-17`, `runner/dispatcher.ts:933,962,981,995,1006,1131,1150`. Evidence `S`.

## Intended behaviour

The prompt expects all four tripped guards (budget, unknown tool, bankruptcy, phase lock) to be reported on one call.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Four-way collision | Both paths return on the first failing guard; no aggregate `rejectedGuards` payload exists (`invoke-guards.ts:10-17`; dispatcher branches at the cited lines) — **F-2** | gap |
| Named guards | Every individual guard has a registered code (`ROUND_BUDGET_EXHAUSTED`, `UNKNOWN_TOOL`, `BANKRUPT`, `PHASE_NOT_ALLOWED`, plus dispatcher-only `PAYLOAD_TOO_LARGE`, `TOOL_NOT_AVAILABLE`, `LIMIT_REACHED`) `S` | guarded |

## Verdict

**GAP — F-2 (Medium).** Deterministic first-failure semantics are implemented; the "all guards fire" contract is not.
