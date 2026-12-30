# Stage 2 — Gates

**Question.** Is an out-of-season event, or more than 20 heads without an
encoded non-crop policy, refused?

**Status: works** — every gate is engine-side and returns a named code
(`source-verified`, `runtime-probed`).

## Gate order in `hostAgritourism`

`src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` evaluates, in
order:

1. `UNKNOWN_PROGRAM` for an offering id that is not a key of
   `AGRITOURISM_OFFERINGS`; the registry tool rejects the same condition with
   `UNKNOWN_PROGRAM` before the engine is called.
2. `CAPACITY_EXCEEDED` for a non-integer head count, `heads < 1` or
   `heads > offering.maxHeadsPerDay` (probed: 61 heads on `u_pick` →
   `CAPACITY_EXCEEDED`).
3. `OUT_OF_SEASON` when `clock.day` is outside
   `[seasonStartDay, seasonEndDay]`.
4. `INSURANCE_REQUIRED` when `nonCropCoverageForAgritourism(state, heads)` is
   false. The gate is encoded, not caller-attested:
   `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` returns
   `true` at `heads <= 20` and otherwise decodes the persisted
   `programsState.applications` seam with
   `src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy` and requires
   a policy whose `sumInsuredCents >= heads × AGRITOURISM_LIABILITY_CENTS_PER_HEAD`
   (25,000) that is active today via `policyActive`.
5. `CAPACITY_EXCEEDED` for the per-day head/hour budget:
   `bookedHeads + heads > MAX_AGRITOURISM_HEADS_PER_DAY` (80) or
   `bookedOwnerHours + ownerHours > MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8).
6. `CAPACITY_EXCEEDED` from the shared owner-day budget:
   `ownerHourConflict(ownerHoursForState(state).ownerHoursUsed + ownerHours, budget)`
   (`src/farmbench/engine/ancillary-income.ts#ownerHourConflict`).
7. `RECORD_CAP_EXCEEDED` at `MAX_AGRITOURISM_EVENTS` (400) events in one crop
   year.
8. `INSUFFICIENT_FUNDS` when cash cannot cover the labour cost.

## Probe evidence (`SEED=1`)

| Call | Result |
|---|---|
| day 20, `farm_tours`, 10 heads | `OUT_OF_SEASON` |
| day 200, `u_pick`, 21 heads, no policy | `INSURANCE_REQUIRED` with `enablingTool: "enroll_non_crop_policy"` |
| day 200, `u_pick`, 61 heads | `CAPACITY_EXCEEDED` |
| day 200, `u_pick`, 60 heads (morning) then 60 heads (afternoon) | `CAPACITY_EXCEEDED` (80-head/day cap) |
| day 301, all four offerings | `u_pick`, `farm_tours`, `school_visits` → `OUT_OF_SEASON`; `harvest_dinner` (220–320) → `OK` |
| day 200 night phase | `PHASE_NOT_ALLOWED` (`declaredPhase: "M/A/E"`) |
| `enroll_non_crop_policy` on `barn` with 1,500,000c cover, renewal day 365 | `OK` (`rate 0.015`, `assetClass "structure"`) |

The policy is encoded on `programsState.applications` as a string
(`encodeNonCropPolicy`: prefix, id, sum insured, rate, renewal day, deductible,
carried, required) and decoded by `decodeNonCropPolicy`; the agritourism gate
never reads a caller label.

## Defects found

- **The policy gate is economically dead.** `nonCropCoverageForAgritourism`
  only bites above 20 heads, but the ancillary phase cap pays at most 6,000c
  (morning) whichever headcount is booked. Hosting 60 `u_pick` heads pays 6,000c
  revenue against 10,800c labour (net −4,800c) and still costs the policy
  premium (1.5% of the 1,500,000c cover = 22,500c on the renewal night). The
  correct agent play is 4 heads, no policy.
- **`INSURANCE_REQUIRED` carries no required amount.** Returning
  `requiredCents: heads * AGRITOURISM_LIABILITY_CENTS_PER_HEAD` would make the
  failure self-correcting.
- **Misleading refusal payload on the daily cap.** In the 60+60-head probe the
  head cap fired, yet the payload reports `maxOwnerHoursPerDay: 8` and
  `maxHeadsPerDay: 80` together, so the agent cannot tell which gate blocked it.
- **`MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8) disagrees with the shared
  `SUSTAINABLE_DAILY_HOURS` (10)** used by `ownerHoursForState`; two different
  day budgets gate the same action.
