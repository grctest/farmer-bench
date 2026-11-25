# Findings and fixes — seasonal-predation farmer

Severity: Critical > High > Medium-High > Medium > Low.

## F-01 — High: range-housing exposure lever not expressible in the public schema

`buy_livestock` reads `housing` to set `herd.housing = 'range'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1062-1074`), but `housing` appears nowhere in `input-schema-fallbacks.ts` and `fallbackArgKeysFor('buy_livestock')` omits it; generated schemas are closed (`tools/registry.ts:247`). **Blocks:** no native tool caller can create the fox-raid exposure branch, so a large part of the seasonal-loss tech tree is unreachable. **Fix:** add `housing`/`housing_kind` (`confined|range`) to the fallback key inventory and mirror it in the herd view.

## F-02 — Medium-High: detailed seasonal band not in observation

`predationRiskView` (`predation.ts:303-324`) is exposed only via `manage_predation action=risk` (`tools/registry/predation.ts:98-102`); `buildObservation` carries only an event-count `predationRiskBand` (`foundation.ts:464`). **Blocks:** the agent is blind to `peakDay`/`daysToPeak`/`nightlyRiskPct` unless it knows to call the tool. **Fix:** publish the view fields in `herdDecisionProjection` with an enabling tool and a pre-peak alert.

## F-03 — Medium: no proactive pre-loss alert

`predationAlerts` (`predation.ts:578-650`) fires on bedding/pests/overdue/kills (after losses), and `observe-alerts.ts:968-979` fires after recorded kills. **Fix:** emit a band-approaching alert when `daysToPeak <= 14` and no control is installed.

## F-04 — Medium: head loss not priced into NAV

`collectRawSums` values livestock at fixed `herd.valueCents` (`scoring.ts:392-395`); `updateLivestock` never scales it (`livestock.ts:291-304`). **Fix:** scale herd value with surviving head/condition.

## F-05 — Medium: no predation driver or counterfactual

`lifecycle-drivers-environmental.ts:6-12` omits predation; reference seed 1 is −470,673 cents and the scripted driver never uses `manage_predation`. **Fix:** add a `predation_guard` careful/control driver and NAV delta.

## F-06 — Low: `requires` strings not normalised to tool names

Hygiene alerts carry `requires: 'manage_predation action=hygiene'` and `observe-views.ts:1790-1804` copies it verbatim into `enablingTool`. **Fix:** split into a bare tool name plus an `action` hint.

## Resolved since the prior audit

- Seasonal risk bands were internal-only → `predationRiskView` published via `manage_predation action=risk` (`predation.ts:303`, `tools/registry/predation.ts:98`).
- Disposal disease mapping inverted/zero-priced → `DISPOSAL_METHODS` now has calibrated `diseaseFactor`/`predationFactor` (`predation.ts:113+`).
- Alerts lacked enabling tools → `requires` → `enablingTool` inference (`observe-views.ts:1790-1804`).
- Hygiene recency written but unread → `predationIntroductionMultiplier` reads bedding/pests (`predation.ts:562-575`) and is applied at `livestock-tick.ts:694`.
- Event flags unwired → `fox_raid`/`wildlife`/`livestock_disease` consumed at `livestock.ts:333-348`.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05 → F-06.
