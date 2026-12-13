# Stage 5 - Forecast arming

Question: can the agent arm protection ahead of a cold night, and does the night advance consume it correctly?

## Arming

`manage_water_ops action=frost` (`tools/registry/water-operations.ts`) -> `water-operations.ts#armFrostProtection`:

- Resolves the field crop id from `cropStand` or the perennial block.
- Checks `water-rights.ts#frostProtectionEligibility`: only a crop in `FROST_TENDER_CROPS` and a forecast within `hardiness + FROST_PROTECTION_FORECAST_BUFFER_C` (3 C) is eligible. The forecast is the **caller-supplied** `forecastMinC` when present, otherwise `dailyWeather(seed, forecastDay).tMinC` (regional).
- Charges `FROST_PROTECTION_COST_CENTS` (18,000) to crop protection, refuses insufficient cash, a duplicate arm for the same field/night (`ALREADY_CONTAINED`), or more than `MAX_FROST_ARMS_PER_NIGHT` (4) pending arms for that night.
- Persists `FrostArmRecord {id: FROST-<year>-<day>-<field>, fieldId, armedYearIndex, armedDay, targetYearIndex, targetDay, resolved, cropId?, forecastMinC?}`.

## Resolution

`water-operations.ts#advanceWaterOpsNight` runs in the labor Night pass (after agronomy in the same tick):

- Due arms are those with `targetOrdinal <= today`.
- The temperature is re-derived from seeded `dailyWeather(seed, targetDay).tMinC`; the stored caller forecast is not used (good anti-cheat, but regional - FC-05).
- `frostProtectionOutcome` returns `survivalFactor` 0.85 when the forecast is <= 0 C and 0.7 otherwise, **whenever a tender crop is named** - independent of whether the night was actually cold.
- The arm is marked resolved and `field.frostGuardOrdinal = today`, `frostGuardSurvivalFactor = survival` (unless a stronger existing guard is active).

## Consumption by agronomy

`agronomy.ts` computes `guardedLastNight = field.frostGuardOrdinal === yearIndex*365 + day - 1`, i.e. it reads a guard stamped on the **previous** day. `water-rights.ts#frostGuardActiveOn` encodes the same `guardOrdinal === cropDayOrdinal(year, day) - 1` rule.

Because agronomy runs before the water-ops pass in the same Night, an arm resolved on night D is:
- not seen by agronomy on night D (the night it was armed for), and
- seen on night D+1 as "last night's guard", where `frostSurvivalFactor` is multiplied into thermal quality unconditionally.

## What that does to the chain

- **FC-01 (High):** the paid protection misses the night it was bought for.
- **FC-02 (High):** the next day gets a 15-30% thermal-quality haircut even if it is warm, while on the actual frost night the graded frost factor can be zero so `thermalQuality * survival * 0 = 0` - the guard suppresses the kill flag but cannot restore quality.
- Capacity is bounded per night, and duplicate/re-arm rules preserve a stronger guard (`activeFactor >= survivalFactor`).

## Stage verdict

Arming: reachable and priced. Consumption: wrong night and wrong direction.
