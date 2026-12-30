# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree. Runtime probes ran on
fixed seed `'1'` through the Bun session/prompt/observability/consultation modules; no model
provider was invoked. Probe scripts ran from `/tmp` and are not committed.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | yes | yes | yes | 7 |
| `src/farmbench/providers/prompt.ts#parseToolCallsFromText` | yes | yes | yes | 5 |
| `src/farmbench/providers/prompt.ts#truncatePromptToFloor` | yes | yes | yes | 2 |
| `src/farmbench/runner/observability.ts#applyObservability` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | yes | yes | 148 |
| `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | yes | yes | yes | 6 |
| `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` | yes | yes | yes | 5 |
| `src/farmbench/providers/session.ts#MIN_USABLE_PROMPT_CHARS` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/providers/prompt.ts` — present
- `src/farmbench/providers/session.ts` — present
- `src/farmbench/providers/conversation.ts` — present
- `src/farmbench/runner/observability.ts` — present
- `src/farmbench/runner/dispatcher-transcript.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/registry/consultation.ts` — present
- `src/farmbench/core/canonical.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/buyer-standing.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` | yes |
| `lat.md/runner-internals.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/provenance-integrity.md` | yes |
| `lat.md/validity-evidence.md` | yes |

## Runtime evidence (seed `'1'`)

| Probe | Observed |
|---|---|
| `parseToolCallsFromText` on prose injection | 0 calls, `parseError: response is not valid JSON` |
| `parseToolCallsFromText` on one fenced call | 1 call |
| `parseToolCallsFromText` on echo-injection fence + legitimate fence | 1 call: injected `sell_spot`, `priceCents: 999999999` |
| `parseAllToolCallBlocks` on the same text | 2 calls (`sell_spot`, `get_observation`) |
| `boundToolResultData` on 600 KB hostile payload | `truncated: true`, `digest === canonicalHash(data)`, raw fence in `preview` |
| `buildDayPrompt` hostile state | injection present, fence escaped (`\"calls\"`), protocol intact |
| `buildDayPrompt` trim budget 4,000–5,000 (floor 4,000) | `truncated: true`, protocol line absent |
| `buildDayPrompt` trim budget 5,500+ | `truncated: true`, protocol line present |
| `applyObservability` `full`/`noisy`/`delayed`/`missing` | pure copies, no parsing; strings stay data; `full` returns same object |
| `observabilityReportKey` seeds `'1'` vs `'2'` | different keys; raw seed absent |
| `invokeTool` hostile extra arg | `VALIDATION_ERROR`, `stateHash` unchanged |
| `advanceConsultationNight` after hostile brief | suggestion `investigate`, confidence `0.788`, brief not echoed in reply |
| `canonicalHash` key order | identical for `{a,b}` and `{b,a}` |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes executed: 12
- Files modified outside this report directory: none
