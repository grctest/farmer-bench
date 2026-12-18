# Stage 5 - Late liability

Does a late job debit cash or standing?

## What the design docs say

- `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents` (141-162): the claim scales with the promised value and grows with every day late, "so accepting more jobs than the farm can finish is net negative".
- `lat.md/finance.md` (Credit and debt): `postCustomWorkLateLiability` "books late liability to losses with any unpaid remainder in accounts payable".
- `lat.md/enterprise-economics.md`: gross is capped, then "reduced by `customWorkLateLiabilityCents` plus a 25% failure charge; only `netCents` reaches cash and `custom_work`, while liability posts to `losses`".

## What the code does

Caller-controlled lateness:

- In `record_ancillary_income`, `daysLate` and `completed` come straight from the call (`finance.ts:2912-2916`); in `accept_custom_job` likewise (`custom-job-market.ts:361-362`). Nothing derives lateness from the offer's `deadlineDay` - that field has no reader at all (`custom-job-market.ts:232-233`, `:265-266`).
- An agent that always omits the arguments is always "on time and completed", so the liability and standing mechanics never fire involuntarily.

Liability is capped and can vanish:

- `record_ancillary_income`: `liabilityCents = min(recordedCents, customWorkLateLiabilityCents(...))` (`finance.ts:3043-3046`). When the phase/season cap leaves `recordedCents = 0`, the liability is 0. If declared costs are also 0, the handler returns `OK` at `finance.ts:3056-3077` **before** the standing block (`:3203-3212`), so a late or failed job at the cap costs no cash and no standing.
- `accept_custom_job`: `liabilityCents = min(revenueCents, ...)` and `netCents = Math.max(0, revenue - liability)` (`custom-job-market.ts:412-420`), so a job can never be net negative - it contradicts the helper's own doc and the unit expectation `margin - fiveDaysLate < 0` in `tests/unit/engine/waste-ancillary-income.test.ts:180-189`.
- `src/farmbench/engine/finance.ts#postCustomWorkLateLiability` (143-195), which would post the full claim against `losses` and `accounts_payable`, has **no production caller**; its only caller is `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:459-464`.

The market path double-charges cash:

- `netCents` already subtracts the liability, but the entries credit cash for the liability a second time (`custom-job-market.ts:428-457`: `cash` debit `netCents`, `custom_work` credit `netCents`, `losses` debit `liabilityCents`, `cash` credit `liabilityCents`). Cash delta is `net - liability`, not `net`.
- Worked example from the constants: offer 4,000c x 2 units = 8,000c, morning cap 6,000c, one day late -> liability 2,800c, net 3,200c, but cash moves +400c (3,200 - 2,800) instead of +3,200c. At ten days late liability = 6,000c, net = 0, cash moves -6,000c.

Standing when late:

- `record_ancillary_income` docks reputation on the named client (`finance.ts:3203-3212`), but no neighbour standing and no contractor standing (see stage 6).
- `accept_custom_job` docks the neighbour twice and contractor once (`custom-job-market.ts:106-130`; see stage 6).

## Verdict

Broken. Liability is voluntary, capped by income, disappears at the cap, and is double-charged to cash on the market path. The documented accounts-payable fallback is dead code.

## Findings

- F57-04 (high): caller-controlled lateness, liability capped by income, vanishes at cap, deadline unused, AP helper dead.
- F57-01 (critical): `accept_custom_job` double-charges late liability to cash.

## Fixes

1. Derive lateness from the persisted offer deadline and the settlement clock (the offer already carries `deadlineDay`/`deadlineYearIndex`); reject a settlement before its work window closes and compute `daysLate` from the clock.
2. Always settle the full late/failure claim through `postCustomWorkLateLiability` (cash first, remainder to `accounts_payable`) regardless of the income cap.
3. Apply standing hits outside the zero-income early return.
4. On `accept_custom_job`, post `cash` debit `net` + `losses` debit `liability` against `custom_work` credit `revenue` so cash delta equals `net`, or delete the second cash credit and keep the income gross.
