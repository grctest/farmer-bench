# Stage 2 - Gates

Is an out-of-season event, or more than 20 heads without an encoded non-crop policy,
refused?

- Probe command (intended): `bun run farmbench smoke --seed 1`, host `u_pick` on day 100
  (out of season), then 30 heads with no policy, then 30 heads after
  `enroll_non_crop_policy`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` :501-636 - season
  gate :517-522, insurance gate :523-530, daily caps :531-564, event cap :565-567.
- `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` :1102-1126,
  `AGRITOURISM_LIABILITY_CENTS_PER_HEAD` :1094.
- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` :415-453,
  `#decodeNonCropPolicy` :456-496, `#policyActive` :166-195,
  `#nonCropReEnrolledDay` :735-751, `#settleDueNonCropPremiums` :767-812.
- `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy` :1270-1360.

## Verdict: works with a policy-lapse caveat

Works:

- Out-of-season is refused with `OUT_OF_SEASON` (day outside the offering's window).
- More than 20 heads without cover is refused with `INSURANCE_REQUIRED` and
  `enablingTool: 'enroll_non_crop_policy'`; the check decodes the persisted policy string
  and requires `sumInsuredCents >= heads * 25,000` cents plus an active policy, so the
  headcount requirement is engine-encoded from state, not caller-attested at the event.
- Per-offering max heads, aggregate daily heads (80), aggregate owner hours (8) and the
  event cap (40) all refuse with `CAPACITY_EXCEEDED`/`RECORD_CAP_EXCEEDED`.
- The policy is a persisted `noncrop_policy:` applications string written by
  `enroll_non_crop_policy` after validating a real asset id and a derived rate.

Caveat (F66-02): `nonCropCoverageForAgritourism` calls
`policyActive(renewalDay, clock.day, reEnrolledDay)` **without** the year context that
`settleDueNonCropPremiums` and the claim paths pass (`non-crop-insurance.ts:786-790`).
`nonCropReEnrolledDay` returns only a day-of-year, so a re-enrolment recorded in a prior
year can keep a lapsed policy "active" for this year's event gate while the premium path
treats it as lapsed.

Fix: pass `{yearIndex, lapsedYearIndex, reEnrolledYearIndex}` at the agritourism gate
exactly as the premium path does.

Findings: F66-02.
