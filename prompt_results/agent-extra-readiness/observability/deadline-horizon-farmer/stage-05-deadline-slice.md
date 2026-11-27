# Stage 5 — Deadline slice

**Claim under test:** does `buildObservation` merge both horizons into `deadlines` without dropping the long ones?

**Source-verified.** `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2933–2963 builds:
1. obligations + scheduled mapped to deadlines, filtered `daysUntil <= NEAR_TERM_DEADLINE_DAYS` (3);
2. `namedDeadlines(...)`, filtered `-7 <= daysUntil <= 60`;
3. a **separately hardcoded** `{id:'insurance:rma:dec10_cutoff', kind:'insurance_claim_cutoff', enablingTool:'report_crop_loss'}` entry with **no horizon filter** (lines 2947–2960);
then sorts by `daysUntil` then id (line 2961). There is **no dedup by id**.

**Runtime-probed (`--seed 1` day sweep):**
| day | named dec10 count | observed dec10 ids | kinds | daysUntil |
|---|---|---|---|---|
| 1 | 1 | 1 | `insurance_claim_cutoff` | 343 |
| 283 | 1 | 1 | `insurance_claim_cutoff` | 61 |
| 284 | 1 | 2 | `insurance_dec10_cutoff`, `insurance_claim_cutoff` | 60, 60 |
| 300 | 1 | 2 | same pair | 44, 44 |
| 344 | 1 | 2 | same pair | 0, 0 |
| 350 | 1 | 2 | same pair | -6, -6 |

The duplicate begins exactly when the 60-day filter admits the named entry (day ≥ 284) and persists past expiry to day 350 (−6 days). The always-present hardcoded entry also surfaces a 343-day-out "deadline" on day 1, outside any advertised horizon.

**Verdict:** FAIL on slice hygiene — merging works, but duplicate ids and an unfiltered far-future entry confuse deadline consumers. Findings F1/F2.
