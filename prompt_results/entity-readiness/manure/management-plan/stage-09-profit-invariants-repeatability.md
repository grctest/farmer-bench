# Stage 9 - Profit, invariants and repeatability

## Verdict: partially functional

The filing record is durable and NAV carries the filing-fee exposure, but the
invariant fault blocks a clean repeatable cycle, and the retention window is
hardcoded.

## Evidence matrix

| Gate | Subject | Mechanism | Source | Evidence |
| --- | --- | --- | --- | --- |
| Settled | NAV liability | filing fee exposure while records retained | `scoring-nav-helpers.ts:79-93` | source-verified |
| Settled | filing record | `coveredCropYearIndices`, `manureApplicationRecordIds`, `recordsRetainedThroughYearIndex` | `registry/compliance.ts:169-191`; `manure-invariants.ts` | source-verified |
| Broken | repeat cycle | invariant throws on effective-vs-design capacity mismatch | `manure-invariants.ts` | source-verified |
| Partial | retention | 5 years hardcoded in handler and invariant | `registry/compliance.ts:148-154`; `manure-invariants.ts` | source-verified |
| Not verified | profit | fees vs avoided penalties | n/a | not re-probed |

## Trace

- The filing fee is a real cash cost (`professional_fees`) and is carried as a
  NAV liability until the retention window passes, so the economics are not
  free.
- `MMP_RECORD_RETENTION_YEARS` is imported in both the handler and the
  invariant, but the invariant compares an exact arithmetic expression
  (`filedAt.yearIndex + MMP_RECORD_RETENTION_YEARS`); changing the constant is
  safe, but the window is not configurable per run -> MP-04 (Low).
- Economic viability is **not established**; no fixed-seed 365-day run was
  executed.
