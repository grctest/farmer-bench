# Verification record — livestock cold winter ration

## Method

Static verification by reading `lat.md` design docs and the cited source symbols. No shell or code execution was available, so no seeded 365-day run or test suite was executed. Claims are traceable to inspected file/line locations; runtime magnitudes are inferred from the code.

## Docs read

- `lat.md/livestock-systems.md` (cold uplifts, winter rations, housing)
- `lat.md/community-welfare.md` (housing and pasture context)
- `lat.md/nutrient-herd-detail.md` (reserves and mortality)
- `lat.md/weather.md` (cold snaps, wind chill, work windows)
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`
- `prompts/environmental-prompts/README.md`

## Claims checked

| Claim | Method | Status |
|---|---|---|
| Cold uplift constants published | `grazing.ts:116-118` | Verified |
| `winterRationForHousing` computes ration, water, bedding | `grazing.ts:547-590` | Verified |
| Confined housing defaults to heated water | `grazing.ts:559`; caller `livestock-tick.ts:1337` | Verified by inspection |
| Winter bedding multiplier applied | `grazing.ts:128`, `:580`; `livestock.ts:409-470` | Verified |
| Cold uplift gated to non-growing season | `livestock-tick.ts:1328-1392` | Verified |
| Wind chill + danger threshold | `livestock-depth.ts:289-305`; `livestock-tick.ts:244` | Verified |
| Reserve coverage and mortality math | `livestock-reserves.ts:196-350` | Verified |
| Bedding dry window mismatch | `observe-alerts.ts:1639-1641` vs `livestock-husbandry.ts:704`, `:786` | Verified |
| Never-bedded herd skips shortfall | `livestock-husbandry.ts:807-828` | Verified by inspection |
| Infinity coverage sentinel | `livestock-reserves.ts:284`, `:352` | Verified |

## Not verified (residual uncertainty)

- Actual head loss and profit delta between winter-prepared and under-fed herds under one seed (requires a run).
- Whether any tool passes `waterHeated` explicitly on another path (only the inspected tick caller was checked).
- The exact JSON transport behaviour for `Infinity` coverage values.

## Enhancement pass

Re-verified against current source, no runtime:

- H1: the `heated` default still exists (`grazing.ts:559`) but the live water path uses real heater state (`livestock-tick-helpers.ts:206-215`; `livestock-reserves.ts:321-323,789`; `effectiveWaterHeated` at `livestock-husbandry.ts:728-738`), and `winterRationForHousing`'s water outputs are unconsumed. Regraded High -> Low.
- M1: the `winterActive` gate still suppresses cold uplift in the growing season (`livestock-tick.ts:1327-1392`). Confirmed.
- M2: `winterBeddingShortfall` still skips `null` bedding age (`livestock-husbandry.ts:811-828`); `livestock-welfare.ts:150-155` treats the same state differently. Confirmed.
- M3: 2-day/day-only bedding windows still exist in `observe-alerts.ts:1639-1641` and `observe-views.ts:2600-2610` versus the year-aware `beddingAgeDays` (`livestock-husbandry.ts:795-804`). Confirmed.
- L1: invalidated - `roundDays` clamps non-finite coverage to 999 (`livestock-reserves.ts:702-704`) on every published path (`:346-347,354-356,401-405`; `livestock-ration.ts:1558-1559`).
- L2: invalidated - `mitigateThermalLoad` scales the whole cold leg, base band included (`livestock-ration.ts:1080-1092`; called at `livestock-tick.ts:253-260`).
- NEW-01: `winterRationForHousing`'s frozen-water/ice-breaking outputs are read by no caller (`grazing.ts:547-590`; `livestock-tick.ts:1337-1392`; `livestock.ts:415-421`; `livestock-nutrition.ts:49-58`).

Could not be verified: actual head loss and profit delta between prepared and under-fed herds for one seed (runtime not re-probed).

Grep queries used: `RUMINANT_COLD_UPLIFT|MONOGASTRIC_COLD_UPLIFT|WINTER_BEDDING_MULTIPLIER|winterRationForHousing|waterHeated|frozenWaterFraction|iceBreakingHoursPerDay`, `waterHeated|winterRationForHousing|winterActive|isPastureGrowingSeason|coldStressIndex|stressIsDangerous`, `beddingAgeDays|BEDDING_DRY_DAYS|beddingDryFor|clockOrdinal`, `UNBOUNDED_DAYS_SENTINEL|POSITIVE_INFINITY|reserveCoverageDays` (scoped to `src/farmbench`).

Evidence class summary: source-verified 6 findings, 2 invalidated, 1 new; runtime-probed none.
