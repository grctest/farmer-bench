# Stage 7 - Failure modes and recovery

Verdict: **Fully functional**.

## Claim under test

Unknown source id, caller-forged accuracy, negative owner-hour charge, duplicate read and
stale-lag action are each rejected specifically, non-destructively and recoverably.

## Evidence matrix

| Failure | Result | Evidence | Class |
|---|---|---|---|
| Unknown source id | `UNKNOWN_ID` + available ids | `info-advice.ts` 435-444 | source-verified |
| Caller-forged accuracy | impossible (closed schema; only `adviceSource` supplies it) | 246-270; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Negative owner-hour charge | impossible (hours from the profile; `chargeAdviceHours` rejects negative) | 691; `market-advice.ts` 176-178 | source-verified |
| Duplicate read | `DUPLICATE_ADVICE_REQUEST` before charge | 472-486 | source-verified |
| Stale retained read | `STALE_ADVICE` + `expiresAt` + enabling tool | 290-301 (`staleRead` 214-231) | source-verified |
| Stale/unknown signal | `STALE_ADVICE`/`UNKNOWN_ID` | 302-310; `market-advice.ts` 488-511 | source-verified |
| Invalid topic | `INVALID_TOPIC` + supported list, before charge | 344-360 | source-verified |
| Unknown crop | `UNKNOWN_CROP` + available subjects, before charge | 459-471 | source-verified |
| Queue full | **not rejected** - silent eviction (EB-07) | 706-713 | source-verified |
| Non-destructive | every rejection returns the input state | each branch | source-verified |

## Notes

The only recovery gap is EB-07; every other enumerated failure is specific and non-destructive.
