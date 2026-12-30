# 05 — Forecast arming

## Scope

Can the agent arm protection ahead of a cold night, and does the night advance
consume it correctly?

## What works (`runtime-probed`)

- `manage_water_ops { action:'frost', fieldId }` reaches `armFrostProtection`
  (`water-operations.ts:370`). On seed 1 it returns `OK`, charges
  `FROST_PROTECTION_COST_CENTS = 18_000`, and stores a record with
  `targetDay` (default current day) (P7).
- `frostProtectionEligibility` (`water-rights.ts:1409`) refuses a bare field
  (`CROP_NOT_FROST_TENDER`) and a forecast above `hardiness + 3 °C`
  (`NO_FORECAST_FROST`). `targetDay` accepts a future day within the year.
- Per-night capacity: `MAX_FROST_ARMS_PER_NIGHT = 4` counts pending arms for the
  same target ordinal; a duplicate field returns `ALREADY_CONTAINED` and the 5th
  returns `CAPACITY_EXCEEDED` (`water-operations.ts:406-432`).
- `advanceWaterOpsNight` (`water-operations.ts:479`) resolves due arms against
  the seeded `tMinC`, calls `frostProtectionOutcome`, marks them `resolved`,
  stamps `frostGuardOrdinal` / `frostGuardSurvivalFactor`, and emits a
  `FROST_PROTECTION_RESULT` notice (P3). It is called from both the agronomy
  night tick (`agronomy.ts:1294`) and the labor night pass
  (`labor-system.ts:578`); a resolved arm is not re-charged or re-resolved.
- `frostProtectionOutcome` returns `survivalFactor` 0.85 (when `tMinC <= 0`) or
  0.7, and the kill gate treats a same-night guard as a rescue
  (`crop-kill-gates.ts`: `max(gradedFrostFactor, survivalFactor)`), so a warm
  night is never penalised (P5).
- Resolved/past records are pruned by `retainedFrostArms` (`ordinal >= now`);
  probe P7 shows `frostArms` empty two days later.
- `manage_water_ops status` publishes `frostArmCapacity` and `frostGuards`.

## What is broken or missing for an AI agent

1. **The arm cannot save a stand on the frost day (FR-01).** The kill gate runs
   on the morning tick using the daily minimum; the arm resolves only at night.
   Probe P3: arm on day 20 → `advance_one_day` → the stand is already `failed`
   and the guard resolves onto a dead stand.
2. **Guard predicate mismatch (FR-03).** `advanceWaterOpsNight` stamps
   `frostGuardOrdinal = now` (the night it resolves) and agronomy checks
   `ordinal === now`. `frostGuardActiveOn` (`water-rights.ts:2102`, used by
   `get_observation` and `manage_water_ops status`) uses `ordinal === now - 1`.
   Probe P4: after a guard at ordinal 20, day 21 reads
   `{ armed: true, day: 21 }` while agronomy kills a day-21 stand. The
   observation also computes `day = (ordinal % 365) + 1`, so ordinal 20 displays
   as day 21.
3. **Regional forecast (FR-04).** Arming eligibility and resolution use
   `dailyWeather(seed, targetDay).tMinC`
   (`registry/water-operations.ts:132`, `water-operations.ts:507`), not
   `weatherForField`, so the forecast the agent reads from
   `get_field_microclimate` (localWeather) does not match the arming verdict.
4. **No proactive arming prompt (FR-06).** There is no alert for a forecast
   freeze; `waterOpsAlerts` only warns for arms already due
   (`water-operations.ts:1155`), so an agent must poll the forecast itself.
5. **Soybean cannot be protected (FR-02).** `frostProtectionEligibility` returns
   `CROP_NOT_FROST_TENDER` for soybean (P9).
6. **Caller-supplied eligibility forecast.** `manage_water_ops frost` accepts
   `forecastMinC` and uses it for eligibility
   (`registry/water-operations.ts:123-137`); the outcome still uses seeded truth,
   so the exploit is only wasted spend, not a free guard.

## Docs vs code

`lat.md/land-water.md` "Water operations" says arming is a priced Evening arm
resolved against actual temperature using `frostProtectionOutcome`. The code
matches; the `frostGuardActiveOn` doc ("a guard stamped for the previous
crop-year night still protects today", `water-rights.ts:2097`) is not what
agronomy implements.

## Verdict

**Partial.** Arming, charging, capacity and night resolution are live and
functional; the guard is defeated by the morning kill and the readout predicate
disagrees with the gate.
