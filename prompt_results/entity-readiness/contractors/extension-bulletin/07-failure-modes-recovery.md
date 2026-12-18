# Stage 7 - Failure modes and recovery

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, 365 days / 1,460 ticks. No runtime probe; codes are read from the handler.

## Question

For an unknown source id, a caller-forged accuracy, a negative owner-hour charge, a duplicate read and a stale-lag action: is each rejection specific, non-destructive and recoverable?

## Evidence matrix

| Case | Evidence class | Handler behavior and evidence | Verdict |
|---|---|---|---|
| Unknown source id | source-verified | `info-advice.ts` lines 436-445 return `UNKNOWN_ID` with `sourceId` and the `available` ids; state unchanged | Specific, non-destructive, recoverable |
| Caller-forged accuracy | source-verified | no `accuracy` argument exists; the closed schema (`additionalProperties: false`) rejects it at the dispatcher boundary (`validateToolArgs`, `src/farmbench/runner/tool-validation.ts` line 252). A direct handler call would ignore it because the handler never reads it | Not expressible; refused |
| Negative owner-hour charge | source-verified | no owner-hour argument exists; `src/farmbench/engine/market-advice.ts#chargeAdviceHours` lines 172-175 throws `RangeError` for negative/non-finite hours, which would classify as a harness fault | Not expressible from the tool; engine guard |
| Duplicate read (same source/topic/subject/day) | source-verified | lines 481-487 return `DUPLICATE_ADVICE_REQUEST` with `sourceId`, `topic`, `requestKey`; the original state is returned; hours are charged once | Specific, non-destructive; recovery is "wait for the next day" but the code does not say so |
| Stale-lag action on a delivered signal | source-verified | `adviceSaleDecision` returns `STALE_ADVICE` with a reason; `sell_spot` refuses before cash moves (`markets-tool-sell-spot.ts` lines 155-170) | Specific, non-destructive, recoverable by a new read |
| Stale read id | source-verified | `staleRead` + `info-advice.ts` lines 291-302 return `STALE_ADVICE` with the read id, expiry and `enablingTool: 'get_advice'` | Specific, non-destructive, recoverable |
| Signal referenced before its due day | source-verified | `adviceSaleDecision` returns `UNKNOWN_ID` ("no matching stored signal"), not a pending/not-yet-due code | Specific but misleading; recovery unclear |
| Owner-hour cap reached | source-verified | lines 499-510 return `NO_OPERATOR` with worked/requested/limit hours but no enabling tool; because the seam never resets, recovery may be impossible (EXT-02) | Non-destructive but not recoverable |
| Mistyped argument types | source-verified | every schema property is `{}` (`docs/reference/tools/observe-5.json`); `stringArgAny` (`registry-types.ts` lines 220-231) returns `''` for a non-string, so `source: 123` silently becomes a generic advice report | **Fail** specificity (EXT-07) |

## Full trace

- **Public tool/action and exact schema**: `get_advice`.
- **Registration and availability predicate**: one entry, phase `*`.
- **Handler**: `infoAdviceToolEntries` invoke; `staleRead`; `adviceSaleDecision`.
- **Engine mutation**: none on every rejection above (the handler returns the input state).
- **Scheduler/Night caller**: none.
- **Persisted state and invariants**: rejections do not append keys, reads or pending requests.
- **Observation/alert**: rejection envelopes carry `code` and `data`; `classifyToolError` keeps domain codes as rejections, not `HARNESS_ERROR`, because they are registered in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`.
- **Ledger/NAV settlement**: none.
- **Exact source symbols**: `UNKNOWN_ID`, `DUPLICATE_ADVICE_REQUEST`, `STALE_ADVICE`, `NO_OPERATOR`, `INVALID_TOPIC`, `INSUFFICIENT_FUNDS`, `UNKNOWN_CROP`, `stringArgAny`.

## Verdict

**Partially functional**: most rejections are specific and non-destructive. The owner-hour refusal is not recoverable in-run, a pre-due signal is reported as unknown, and mistyped arguments are silently ignored rather than rejected.
