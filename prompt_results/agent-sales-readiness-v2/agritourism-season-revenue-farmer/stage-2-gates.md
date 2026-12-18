# Stage 2 - Gates

- Status: **works**. Every documented gate refuses before mutation with a specific code.
- Evidence: **runtime-probed** (`/tmp/opencode/agri-probe.out`) + **source-verified**.
- Symbols: `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (545-679),
  `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` (1129-1153),
  `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy` (452-492), `#policyActive` (164-193),
  `src/farmbench/tools/registry/diversification.ts#offer_agritourism` (149-186).
- Docs: `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`,
  `lat.md/information-programs.md#Insurance`.

## What works (probed on seed 1 unless marked source-verified)

| Gate | Trigger | Result |
|---|---|---|
| Season | `harvest_dinner` on day 150 (window 220-320) | `OUT_OF_SEASON` |
| Per-offering head cap | `u_pick` with 61 heads (max 60) | `CAPACITY_EXCEEDED` |
| Daily head + owner-hour cap | third event after 80 heads / 8h | `CAPACITY_EXCEEDED` with `bookedHeads:80`, `maxHeadsPerDay:80`, `maxOwnerHoursPerDay:8` |
| Non-crop cover | 60 heads, no policy | `INSURANCE_REQUIRED`, `enablingTool:"enroll_non_crop_policy"` |
| Record cap | 41st lifetime event | `RECORD_CAP_EXCEEDED` |
| Bad head count | `heads < 1`, non-integer | `CAPACITY_EXCEEDED` (source-verified, 553-559) |

The policy gate is state-derived, not caller-attested: `nonCropCoverageForAgritourism`
decodes `noncrop_policy:` strings from `programsState.applications`, requires
`sumInsuredCents >= heads * 25_000`, and requires the policy to be active for the current day.
There is no argument through which a caller can claim to be insured. At exactly 20 heads no
policy is required, matching the "above 20 heads" rule.

## What is broken or missing for an AI agent

1. **Gate timing follows the March-based run calendar.** `clock.day` is a crop-year run day
   (day 1 = March 1, `src/farmbench/core/calendar.ts#calendarDateFromRunDay`). Read that way,
   `u_pick` (150-280) runs Jul 28 - Dec 5 and `school_visits` (120-270) runs Jun 28 - Nov 25,
   including summer break. Read as January-based day-of-year the windows are plausible
   (u_pick May 30 - Oct 7). The windows look authored against a Jan-based calendar without the
   `janDayOfYearFromRunDay` conversion the extension tables use.
2. **The gate accepts caller-set cover with no premium paid yet.** `enroll_non_crop_policy`
   takes any positive `sumInsuredCents` (no relation to the insured asset's value) and the
   probe shows cash is unchanged at enrollment (`afterEnroll.cash 10000000`). The premium is
   only posted by `settleDueNonCropPremiums` on `policy.renewalDay` (`non-crop-insurance.ts:762-859`),
   so a policy with `renewalDay: 365` unlocks the whole season before any premium is paid.
3. **The agritourism gate omits the year context.** `nonCropCoverageForAgritourism` calls
   `policyActive(renewalDay, day, reEnrolledDay)` without the
   `lapsedYearIndex`/`reEnrolledYearIndex` argument that `get_insurance_status`
   (`observe.ts:1229-1244`) and the premium pass pass. In a one-year attempt this cannot
   diverge, but it is an inconsistent read of the same policy.
4. **Refusal codes are semantically loose.** An unknown offering returns `UNKNOWN_PROGRAM`
   (a programs-domain code) from both the tool (`:161-163`) and the engine (`:552`), and a bad
   `heads` value returns `CAPACITY_EXCEEDED` rather than `VALIDATION_ERROR`.
5. **Record-cap refusal is a dead end.** `RECORD_CAP_EXCEEDED` carries no explanation or
   enabling tool, and there is no tool that retires agritourism events
   (`retire_enterprise` covers only livestock, apiary, energy and digester,
   `diversification.ts:663-724`).

## Fix

- Re-author the four season windows in run-day terms (or convert a January-based source table
  with `src/farmbench/core/calendar.ts#janDayOfYearFromRunDay`), and pin them to the crop-year
  calendar in a unit test.
- Bind `sumInsuredCents` to the insured asset's value (or a published liability limit) and
  require the current-year premium to be paid before `policyActive` returns true for coverage
  purposes; alternatively post a pro-rata premium at enrollment.
- Pass the year context in `nonCropCoverageForAgritourism`, mirroring `get_insurance_status`.
- Return `UNKNOWN_ID` for an unknown offering and `VALIDATION_ERROR` for an invalid head count.
- Add an agritourism retirement/aging path (see stage 5 / F66-2) and name it in the
  `RECORD_CAP_EXCEEDED` payload as the enabling tool.
