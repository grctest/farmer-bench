# Stage 8 - Failure modes and recovery

## Verdict: partially functional

The filing handler returns specific, non-destructive codes for ordinary
failures, but the invariant fault is a harness crash rather than a rejection,
and the construction-review path silently succeeds without doing anything.

## Evidence matrix

| Failure | Trigger | Result | Non-destructive? | Source | Evidence |
| --- | --- | --- | --- | --- | --- |
| Not applicable | < 500 AU | `PREREQUISITE` + `get_mmp_status` | yes | `registry/compliance.ts:77-87` | source-verified |
| Annual before initial | `kind='annual_update'` | `PREREQUISITE` | yes | `registry/compliance.ts:92-101` | source-verified |
| Double initial | `kind='initial'` after filing | `ALREADY_FILED` | yes | `registry/compliance.ts:102-111` | source-verified |
| No fee due | annual, `dueYearIndices=0` | `PREREQUISITE` | yes | `registry/compliance.ts:117-129` | source-verified |
| Insufficient cash | fee > cash | `INSUFFICIENT_FUNDS` | yes | `registry/compliance.ts:137-147` | source-verified |
| Invariant fault | herd AU > 500, design <= 500 | **`TypeError` (harness)** | **no** | `registry/compliance.ts:174`; `manure-invariants.ts` | source-verified |
| Construction review | notice followed | `file_report` returns `OK`, no state change | misleading | `registry/compliance.ts:590-599`; `observe-alerts.ts:3360-3361` | source-verified |

## Trace

- Ordinary rejections are specific and leave state untouched.
- The invariant fault occurs after the filing fee has been posted and the plan
  written, so it corrupts the tick (the run throws) rather than returning a
  code -> MP-01.
- Following the construction-review notice leads to a no-op `OK`, so an agent
  believes the review is filed while the 25,000 ¢ penalty remains armed -> MP-02.
