# Stage 3 — Hour conflict

`ownerHourConflict` must be applied when off-farm hours are accepted, refusing requests beyond available hours.

## Intent (docs)

`lat.md/community-welfare.md#Owner work capacity` — the owner's hours are finite and cap work.

## Source-verified chain

- `src/farmbench/engine/ancillary-income.ts#ownerHourConflict:88-95` returns `offFarmHours > ownerHoursAvailable` after non-negative validation. It is a plain boolean against a supplied availability number.
- Live caller: `tools/registry/finance.ts#record_ancillary_income:2091-2106` sets `ownerHoursAvailable = ownerAvailable ? OWNER_ANCILLARY_HOURS_AVAILABLE (12, finance.ts:125) : 0`, reads `ownerHours` from the call (default `units + offFarmHours`), and when a conflict exists returns `CAPACITY_EXCEEDED` with `{ownerHours, ownerHoursAvailable}` and **no ledger write** (the postings are at `:2229-2306`, after this early return).
- A second live caller is `engine/custom-job-market.ts:381`, which applies the same boolean with `CUSTOM_JOB_OWNER_HOURS_AVAILABLE` when posting jobs.

## Verdict

**Functional.** The boolean is a real gate at the acceptance boundary, not an advisory helper; the 12-hour constant is published at `finance.ts:125` and is not caller-adjustable.
