# Gate 10 - Repeatable and economical

**Verdict: PASS WITH CAVEATS**

A second run reproduces the disclosure because every stochastic input is seed-addressed and every projection is a pure function of persisted state; guard paths fail safely. Support cost is bounded and reported separately from farm economics. The caveats are that the prompt-slice functions are not exported for independent recomputation (OBS-10), the critical preview can truncate its own JSON mid-record (OBS-06), and no runtime repeat was executed in this audit.

## Chain under test

Same seed, same state, two observation builds: byte-identical alerts, notices, deadlines and prompt window. Then one oversized tool result: bounded payload with a critical preview.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `get_observation` and every read tool; `boundToolResultData` applies to all dispatcher results | source-verified |
| Registration/availability predicate | Phase `'*'` reads; dispatcher admission | source-verified |
| Handler | `buildObservation`; `observationWithSessionContext`; `boundToolResultData` | source-verified (`dispatcher.ts:1048-1060`; `dispatcher-transcript.ts:246-281`) |
| Engine mutation | None on the read path; oversized results are bounded, not mutated | source-verified |
| Scheduler/Night caller | Not applicable to the read | - |
| Persisted state | Read-only; `LAST_PROJECTED_OBSERVATION` is a session `WeakMap` outside farm state | source-verified (`dispatcher-transcript.ts:45-98`) |
| Observation/alert | Deterministic ordering by `alertPriority` then `byId` (UTF-16 code units, `compareCodeUnits`), never locale | source-verified (`observe-alerts.ts:4684-4738`; `observe.ts:4684-4687`) |
| Recovery action | n/a | - |
| Buyer/disposal gate | Unaffected | source-verified |
| Ledger/NAV settlement | Unaffected by the read; `finance.navCents` is a snapshot, not a settlement | source-verified (`observe.ts:4398-4401`) |
| Support-cost evidence | `estimateJsonBytes` (conservative over-count), `MAX_TOOL_RESULT_BYTES` 512 KiB, `MAX_TOOL_RESULT_PREVIEW_CHARS` 2,000, `MAX_CRITICAL_RESULT_PREVIEW_CHARS` 1,200; prompt window publishes `estimatedChars`, `maxPromptChars`, `toolSchemaChars`, `outputReserveChars`, `trimmedSections`, `truncated`, `overflow` | source-verified (`limits.ts:19-26`; `prompt.ts:917-950`) |
| Exact source symbols | `boundToolResultData`, `estimateJsonBytes`, `decisionCriticalPreview`, `MAX_TOOL_RESULT_BYTES`, `MAX_TOOL_RESULT_PREVIEW_CHARS`, `MAX_CRITICAL_RESULT_PREVIEW_CHARS`, `selectPromptAlerts`, `truncatePromptToFloor`, `PromptWindow` | source-verified |
| Evidence class | source-verified | - |

## Proof

- Determinism: RNG draws are addressed by `(seed, stream, day, phase, index)` with a fixed domain tag, and canonical hashing sorts by UTF-16 code units (`lat.md/design-decisions.md#Determinism first`, committed-artifact; `compareCodeUnits` imported and used in `observe-alerts.ts` source-verified).
- The observation cache is keyed by state identity and a key covering seed, yesterday flag, NAV, rounds and full transcript entries (`lat.md/runner-internals.md#Observation and result caching`, committed-artifact), so a cache hit cannot mix two states.
- Guard paths fail safely: `estimateJsonBytes` returns `limit + 1` for cycles/BigInt rather than guessing; `boundToolResultData` catches serialization failure and returns a truncated descriptor instead of throwing (`dispatcher-transcript.ts:247-259`).
- Support cost stays separate: the prompt window reports characters and sections trimmed; no farm money field is derived from them.
- No runtime repeat was executed; the repeat claim is source-derived from determinism, not re-probed.

## Gaps

- **OBS-10 (Low)** - `selectPromptAlerts` and `truncatePromptToFloor` remain module-private (`prompt.ts:282,378`), so a verifier can read the window counters but cannot independently recompute the slice. This is the prior audit's still-open finding.
- **OBS-06 (Low)** - `decisionCriticalPreview` serializes the critical object and then slices the string to 1,200 chars (`dispatcher-transcript.ts:262-279`), which can cut the JSON mid-record. The structured `critical` field is still returned intact in the object, so machine readers keep it, but the `preview` text can end in an unterminated fragment and lose later deadlines. The preview is not parsed by any consumer in the dispatcher.
