# Stage 7 - Failure modes and recovery

Verdict: **Fully functional**.

## Claim under test

Unknown source id, caller-forged accuracy, negative owner-hour charge, duplicate read and
stale-lag action are each rejected specifically, non-destructively and recoverably.

## Evidence matrix

| Failure | Result | Evidence | Class |
|---|---|---|---|
| Unknown source id | `UNKNOWN_ID` with the available ids | `info-advice.ts` 435-444 | source-verified |
| Caller-forged accuracy | impossible: `accuracy` is not a schema property and the schema is closed | 246-270 (`additionalProperties: false`), validated through `src/farmbench/runner/tool-validation.ts#validateToolArgs`; the value only comes from `adviceSource` | source-verified |
| Negative owner-hour charge | impossible: owner hours are never read from the caller | handler uses `source.ownerHours` (691); `chargeAdviceHours` rejects negative input (`market-advice.ts` 176-178) | source-verified |
| Duplicate read | `DUPLICATE_ADVICE_REQUEST` before any charge | 472-486 (`adviceRequestKey` includes source/topic/subject/day) | source-verified |
| Stale retained read | `STALE_ADVICE` with `expiresAt` and `enablingTool` | 290-301 via `staleRead` 214-231 | source-verified |
| Stale/unknown signal | `STALE_ADVICE`/`UNKNOWN_ID` from `adviceSaleDecision` | 302-310; `market-advice.ts` 488-511 | source-verified |
| Invalid topic | `INVALID_TOPIC` with the supported list, before any charge | 344-360 | source-verified |
| Unknown crop | `UNKNOWN_CROP` with available subjects, before any charge | 459-471 | source-verified |
| Queue full | **not rejected** - oldest request is silently evicted | see NC-06 | source-verified |
| Non-destructive | every rejection returns the input `state` unchanged | each branch returns `{ state, code, data }` | source-verified |

## Notes

All enumerated rejections are specific and non-destructive. The one recovery gap is NC-06: a
charged request can be silently dropped when the pending queue is full, with no rejection code.
