# Specific code

**Docs:** `lat.md/error-model.md#Error taxonomy`, `lat.md/tool-domains.md#Result codes`. **Source:** `runner/dispatcher.ts` guard branches, `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `runner/failure-classification.ts#classifyFailure:37`. Evidence `S`.

## Intended behaviour

The rejection names its guard rather than a generic `NOT_FOUND`.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Each guard | Specific registered code per guard (`ROUND_BUDGET_EXHAUSTED`, `PAYLOAD_TOO_LARGE`, `LIMIT_REACHED`, `UNKNOWN_TOOL`, `TOOL_NOT_AVAILABLE`, `BANKRUPT`, `PHASE_NOT_ALLOWED`) `S` | guarded |
| Classification | `classifyFailure` has a fixed seven-class precedence and keeps harness faults distinct (`failure-classification.ts:37-55`) `S` | guarded |
| Unregistered codes | `requireToolResultCode` throws on codes outside the registry `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
