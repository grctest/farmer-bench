# Stage 3 - Hour conflict

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none (dispatcher probe skipped).
**Intent (committed-artifact):** `lat.md/enterprise-economics.md#Ancillary income`
("off-farm work and ancillary enterprises add capped income with owner-hour
conflicts").

## Claim

A request beyond the published owner-hour allowance must be rejected without
posting income.

## Source trace (exact fields)

| Field | Current source |
|---|---|
| Schema | `ownerHours` (alias `owner_hours` mirrored by `normalizeToolArgKeys`, `registry-types.ts:354-399`), `offFarmHours`. |
| Registry / availability predicate | The conflict guard itself is conditional: `(input['ownerHours'] !== undefined \|\| offFarmHours > 0)` (`finance.ts:2902-2905`). |
| Handler | `src/farmbench/engine/ancillary-income.ts#ownerHourConflict` (`:83-90`) = `offFarmHours > ownerHoursAvailable` (strict `>`; exactly 12 is allowed, >12 rejected). Called from `finance.ts:2900-2911`; `ownerHoursAvailable = OWNER_ANCILLARY_HOURS_AVAILABLE = 12` (`finance.ts:176`); `ownerHours = numberArg(input, 'ownerHours', units + offFarmHours)` (`:2901`). |
| State mutation | None on rejection: the guard returns the original `state` (`:2906-2910`). |
| Ledger posting | None on `CAPACITY_EXCEEDED`. |
| Observation | `data: { ownerHours, ownerHoursAvailable }` (`:2909`). |
| Invariant | Strict over-allowance check; rejection is side-effect free and happens before any settlement/once-key/posting logic. |
| Evidence class | source-verified. |

## What works

- `ownerHourConflict` is a clean strict comparison with non-negative validation
  (`:87-89`), so a request of exactly the 12-hour allowance is accepted and a
  request above it is rejected.
- For wage-only work (`offFarmHours > 0`) the check always runs, returns
  `CAPACITY_EXCEEDED`, and leaves state untouched.
- For an explicit `ownerHours` argument the check also runs, including when the
  snake_case alias `owner_hours` is supplied (the dispatcher mirrors it to
  `ownerHours` before the handler reads it).

## What is broken or missing

- **F1 (high):** the guard condition is `(input['ownerHours'] !== undefined ||
  offFarmHours > 0)`. A custom-work call that omits `ownerHours` **and** has
  `offFarmHours === 0` skips the check entirely, even though `ownerHours`
  defaults to `units + offFarmHours`. `post_custom_offer` accepts any positive
  safe-integer `units` (`finance.ts:2715-2722`), so a multi-unit job can settle
  beyond the 12-hour allowance with no conflict check and no rejection.
- **F2 (medium):** when `ownerHours` *is* supplied, its value is caller-owned;
  the handler never derives custom-work hours from the published offer. The
  sibling path `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours`
  (`:205-211`) *does* derive `round(units * hoursPerUnit + offFarmHours)`
  unconditionally, so the two entry points disagree. The 12-hour allowance is
  also a local literal (`finance.ts:176`) duplicating the published constants
  `CUSTOM_JOB_OWNER_HOURS_AVAILABLE` (`custom-job-market.ts:31`) and
  `OWNER_OPERATOR_BANDS.maxHoursPerDay` (`labor.ts:522-525`, catalog value 12 in
  `catalog/data/labour/labour.json:25`), creating single-source drift risk.

## Scope note

Per the prompt, wage eligibility is governed **only** by owner hours and the
12-hour conflict check. Worker injury/illness are hired-labour staffing
constraints and are not evaluated here. Already-worked farm hours are not
subtracted by this handler; that is folded into F3 as a workload-signal /
repeat-allowance concern rather than a separate "injury gate" claim.

## Fix

- Remove the conditional and call `ownerHourConflict` unconditionally on the
  resolved `ownerHours` (F1). Derive custom-work hours from published units and
  `CUSTOM_JOB_HOURS_PER_UNIT` instead of trusting the caller, and consolidate
  the allowance behind one published authority (F2). See
  `findings-and-fixes.md` for exact symbols.

## Regression scenarios

- Positive: `post_custom_offer` with `units: 20`, then `record_ancillary_income`
  for that offer with completed harvest evidence and **no** `ownerHours`/
  `offFarmHours` -> must return `CAPACITY_EXCEEDED`, post nothing, and report
  `ownerHours`/`ownerHoursAvailable`.
- Negative: the same offer with `units: 3` and no `ownerHours` -> `OK`, posting
  the capped amount; a wage-only call with `offFarmHours: 13` ->
  `CAPACITY_EXCEEDED`; a call at exactly `ownerHours: 12` -> accepted.
