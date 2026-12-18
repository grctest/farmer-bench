# Stage 3 - Intake and ration response

## What works (source-verified)

- `#heatFactorForHerd` (`livestock-ration.ts:1022-1059`) composes humidity,
  ventilation hours, density, water availability, shelter recovery and sheep
  shear relief into one heat factor. `herdDiscipline` applies it to gain and
  yield for every herd, managed or not (`livestock-husbandry.ts:216-240`,
  `248-269`).
- Gain settlement consumes `discipline.gainMultiplier`
  (`livestock-tick.ts:553-559`, `931-941`), and egg/milk output consumes
  `effectiveYieldMultiplier` (`livestock-tick.ts:1589-1612`,
  `livestock-tick-helpers.ts:566-578`).
- `herdSufficiency`/`updateLivestock` scale production by feed and water
  sufficiency, so a heat-driven output cut flows through the ordinary path
  (`livestock-tick-helpers.ts:260-384`, `livestock.ts:230-321`).
- `evaluateRation` (`livestock-ration.ts:195-294`) is a pure ration-completeness
  scorer. Contrary to the previous report, it does **not** apply heat intake or
  weather; heat is applied by the tick and discipline paths above.

## Gaps for an agent

- **Unmanaged layers are charged heat twice on yield** (H2): `herdDiscipline`
  already returns the heat factor, and `baselineHeatFactor`
  (`livestock-tick.ts:867-873`) multiplies it in again at `918`. At 38 C that is
  0.49 instead of 0.7. Gain is charged once.
- `heatIntakeFactor` never reduces feed need or ration consumed - it is an
  output-efficiency penalty, so hot animals still eat (and cost) the full
  ration (L5).
- Stock-water need does not rise with heat (`livestock-tick-helpers.ts:354-356`,
  `livestock-ration.ts:474-484`), so the drinking side of heat response is not
  modelled (M5).
- The applied intake factor is not published on the herd record (M6).

## Verdict

**Functional**: heat-adjusted gain and yield really reach production, but the
double layer charge and missing water response distort the heat economics.
