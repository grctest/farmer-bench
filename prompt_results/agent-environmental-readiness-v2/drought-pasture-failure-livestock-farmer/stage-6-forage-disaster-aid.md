# Stage 6 — Forage disaster aid (drought–pasture failure)

## Intent

`lat.md/compliance-trade.md` intends disaster-aid eligibility checks and a payout that settles cash.

## Verified implementation

- `FORAGE_DISASTER_EVENTS` and `evaluateDisasterAid` (`engine/disaster-aid.ts:12,147`) implement eligibility against event id, loss/report day, acres, documents and pool remaining. `source-verified`.
- The tool `claim_disaster_aid` (`tools/registry/disaster-aid.ts:141-174`) calls the authority and settles an eligible claim; `file_acreage_report` / `enroll_insurance` are enabling tools in the registry. `source-verified`.

## Verdict

**Partial.** `disaster-aid.ts:157-162` catches any `RangeError` from `evaluateDisasterAid` and returns generic `VALIDATION_ERROR` with only `errorMessage`, hiding which day/acres was invalid. Finding **F3** (LOW).

## Fix

Validate `lossDay`/`reportedDay` bounds in the tool before calling, and echo the failing field path in `data.field`.
