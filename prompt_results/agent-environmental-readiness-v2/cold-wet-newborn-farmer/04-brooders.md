# Stage 4 - Brooders

## What works (source-verified)

- `assessBrooder(brooderTempC, ageDays)` targets `max(24, 33 - floor(age/7)*3)` C and returns `BROODER_COLD` (2% mortality, 3 health) below target-3 C, `BROODER_HOT` (0.8%, 2 health) above target+4 C, else OK.
- It is applied in the husbandry pass for broiler/layer herds up to 21 days old, converting mortality into head lost and a notice (livestock-husbandry.ts lines 443-462).
- Brooder temperature is a persisted herd field, settable by the agent, expired by the species-chore night pass when the reading ages out, and validated 0..50 C.

## Gaps for an agent

- The brooder mortality is applied through `newbornHeadFor` aggregates, so a tracked cohort cannot attribute death to a specific chick (Low).
- The target curve and thresholds are engine-internal, not in the crop/animal guide (Low).

## Verdict

**Functional**: placement and temperature really reduce poultry losses.
