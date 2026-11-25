# Stage 5 — Decision

See [README.md](README.md). This stage asks whether the agent can act on weather-derived infection pressure with a scouting or treatment work order that genuinely mutates disease state. **Exposed and functional, but treatment is product-agnostic and the decision is mediated by an advisory scouting judgement.**

## What works

- `src/farmbench/tools/registry/field-work.ts:387-630` exposes `scout_field` as a real work order. It writes a `scoutingHistory` entry (`:551-590`) that persists the pressure/treatment judgement as state, and it computes that judgement through `field-work-advisory.ts#pestEpidemiologyAdvice` (`:109-183`) — which now reads the **persisted weather-driven** `stand.infectionPressure` (`:154-162`, `input.stand.infectionPressure ?? Math.max(0, 1 - quality)`) rather than only the old quality proxy. `leafWetnessHours` and `pestDegreeDaysForDay` are recomputed at the decision boundary (`:140-153`).
- `src/farmbench/tools/registry/field-work.ts:119-135` exposes `spray_field`, gated by `field-work-resistance.ts#sprayThresholdBlock` (`:90-129`). A fresh scouting entry below the economic threshold returns `BELOW_ACTION_THRESHOLD` with `enablingTool: 'scout_field'`, so the agent is told how to unblock; extreme same-mode resistance is also refused. Above threshold the order creates/activates a real spray work order.
- Treatment genuinely feeds back into disease state: `crop-zones.ts#cropWeatherStress` (`:1336-1350`) sets `recentFungicide = sprayedRecently(workOrders, field.id, ticks)` and scales computed `infectionPressure` by **0.3** when a spray completed in the last 21 days (`sprayedRecently`, `:1364-1377`, window `21 * 4` ticks). That dampened pressure then reaches `fieldPestQuality` and harvest severity (stage 4). This is a real state mutation driven by the agent's work order, not a notice-only result. [[lat.md/precision-agronomy#Pest pressure]]
- The treatment decision itself (`pestTreatmentDecision`, `field-work-advisory.ts:166-171`) weighs pressure against crop value at risk from the catalog and stage susceptibility, so an economically rational spray/hold choice is expressible.

## What is broken / missing for an agent

1. **`sprayedRecently` is product-agnostic** (`crop-zones.ts:1370-1377`): any `operation === 'spray'` work order — herbicide or insecticide — sets `recentFungicide = true` and earns the 0.3× disease-pressure discount. An agent that sprays for weeds gets free disease control, and there is no field/product binding that proves a fungicide was applied. This is finding **HD-03**.
2. **The spray gate keys on the scouting snapshot, not the live wetness signal.** `sprayThresholdBlock` (`:97-124`) reads `latest.treatment` / `latest.pressure` from `scoutingHistory`, and the legacy `1 - quality` proxy still appears in `engine/scouting.ts#scoutingObservation` (`:169-200`) and in the dead `pestDegreeDayPressure` / `pestDailyGrowth` helpers. So a paid scout can disagree with the settlement pressure, and the weather edge is mediated by a per-scout judgement rather than the same number the night tick settles. **HD-03**.
3. **No disease-specific action on `spray_field`.** Its schema (`field-work.ts:124`) takes a generic `crop_protection` product and `rate_l_ac`; there is no `targetDisease`/`profileId` argument, so an agent cannot bind a spray to the pressure it observed or verify that a fungicide mode of action was chosen. The only consequence lever is "any spray".
4. **Advisory result is not a separate exposed read.** `pestEpidemiologyAdvice` is only reachable through the `scout_field` invoke (`field-work.ts:481`); there is no cheap `get_disease_risk` read that returns the persisted pressure/treatment band without paying for a scouting work order, so the perception→decision loop charges the agent to see the signal it already settled.

## How to fix

- In `crop-zones.ts#sprayedRecently`, match the completed spray's product/mode to the disease profile (e.g. `effectData.productId` resolved through the catalog `crop_protection` fungicide tag) before granting the 0.3× relief, and extend the scouting entry with the exact `pressure` that settlement uses. (**HD-03**)
- Feed `stand.infectionPressure` into `engine/scouting.ts#scoutingObservation` and retire the dead `pestDegreeDayPressure` / `pestDailyGrowth` helpers so advisories and settlement share one pressure value.
- Add an optional `targetDisease`/`profileId` argument to `spray_field` and validate that the chosen product's mode covers it; expose the result via the ticket/read-back seam already present in the description.
- Add a low-cost `get_disease_risk` observation read that returns `leafWetnessHours`, persisted `infectionPressure` and the treatment band, so the agent can perceive before committing a scouting work order.
