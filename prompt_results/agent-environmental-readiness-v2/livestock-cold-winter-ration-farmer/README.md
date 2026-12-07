# Livestock cold-winter-ration farmer readiness audit

Audit of whether cold winters and wind-chill (feed demand, bedding, housing, reserves, mortality) work end-to-end through FarmBench's public tool surface over a 365-day season. Prompt: `prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md`.

## Verdict

**Partially ready.** Cold uplifts, winter rations, bedding multipliers, wind-chill danger and reserve coverage are implemented and consumed by the night tick. The largest gap is that confined housing silently assumes heated water, so the frozen-water and ice-breaking labour the winter model is meant to price never fire for the common housed case. Mid-season cold snaps also miss the feed uplift because it is gated to the non-growing season.

## Documents

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: cold forecast, reserves, housing capacity |
| [02-cold-uplift.md](02-cold-uplift.md) | `RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT` |
| [03-winter-ration-housing.md](03-winter-ration-housing.md) | `winterRationForHousing`, housing, state mutation |
| [04-bedding.md](04-bedding.md) | `WINTER_BEDDING_MULTIPLIER`, consumption and allocation |
| [05-wind-chill-danger.md](05-wind-chill-danger.md) | `coldStressIndex`, `stressIsDangerous` |
| [06-reserves-mortality.md](06-reserves-mortality.md) | Cover days and cold-driven mortality |
| [07-profit.md](07-profit.md) | Whether winter preparation is rewarded |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | Verification record and residual uncertainty |

## Primary evidence

- Docs: `lat.md/livestock-systems.md`, `lat.md/community-welfare.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- Code: `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/livestock-depth.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`.
