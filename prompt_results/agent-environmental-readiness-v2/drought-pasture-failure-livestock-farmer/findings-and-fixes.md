# Findings and fixes — drought-pasture-failure livestock farmer

Severity: Critical > High > Medium-High > Medium > Low.

## F-01 — High: drought water penalty has no cash bite (free top-ups)

`manage_livestock action=water` adds `quantityL` to `waterReserveL` with no ledger posting or price (`src/farmbench/tools/livestock/registry-livestock.ts:1154-1156`), while the 1.5× demand (`livestock-tick-helpers.ts:319`) and 0.035 shortfall mortality (`livestock.ts:241-245`) are real. **Blocks:** the central drought preparation decision costs nothing, so a profit-maximising agent can ignore water economics. **Fix:** route water purchases through a priced ledger entry (per-litre cost or `water-rights.ts#irrigationEnergyCostCents`).

## F-02 — High: no drought survival driver or NAV counterfactual

`ENVIRONMENTAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`) has no drought/reserve lens; `lifecycle-drivers.ts` has no drought driver; seed 1 profit is −470,673 cents (`docs/reference/scripted-year-baseline.json`). **Blocks:** no fixed-seed year proves the strategy profitable. **Fix:** add a `drought_survival` careful/control driver, a published NAV delta and a profitability-floor gate.

## F-03 — High: observed drought factor disagrees with the engine

`herdDecisionProjection` (`tools/registry/foundation.ts`) derives `droughtForageFactor` from `state.climate?.regime?.kind === 'drought'`, while the tick uses `isEventActive(state.events, 'drought', ticks)` (`livestock.ts:328-333`, `:399`; `livestock-tick.ts:910`). **Blocks:** the agent can be told pasture is healthy while the engine withers it, or vice versa. **Fix:** compute the observed factor from both signals with the event taking precedence.

## F-04 — Medium-High: mortality and condition not priced into NAV

`collectRawSums` values livestock at unchanged `herd.valueCents` (`scoring.ts:392-395`); `updateLivestock` never scales it (`livestock.ts:291-304`). **Fix:** scale herd value with surviving head and condition, or add a signed reserve/cover NAV adjustment.

## F-05 — Medium: no pre-claim aid eligibility view

Prerequisites and document requirements surface only on `DISASTER_PREREQUISITE_MISSING`/`VALIDATION_ERROR` (`registry/disaster-aid.ts:174-187`), and the 30-day notice clock is not published before filing. **Fix:** add `get_disaster_aid_status` and a proactive alert with `enablingTool: 'file_disaster_aid_documents'`.

## F-06 — Medium: no event-linked cover-days alert

`reserveAlerts` (`observe-alerts.ts:1211`) fires on low reserves but does not name the drought aid path or the water-cost tradeoff. **Fix:** add a drought-specific alert with `enablingTool: 'claim_disaster_aid'`.

## F-07 — Low: stale dead-code banner

`housing-grazing.ts:2-7` still describes its helpers as having no tick/tool callers and no parcel with pasture; both are now false. **Fix:** update or remove the banner.

## Resolved since the prior audit

- Drought never withered pasture → `DROUGHT_FORAGE_FACTOR`/`droughtForageFactor` now wired (`grazing.ts:106-111`, `:150-171`; `livestock.ts:399`).
- `pastureAcres` had no writer → `manage_pasture assign` (`field-work.ts:978`), `assign_pasture` (`housing.ts:622`), `lease_pasture` (`leases.ts:627`).
- 1.5× water demand wired at `livestock-tick-helpers.ts:319`.
- Disaster aid caller-trusted and horizon-crossing → filing verification (`disaster-aid.ts:210-235`), acre cap (`:236-249`), dueDay clamp (`:268`), enabling tool (`registry/disaster-aid.ts:256-258`).
- Detailed reserve/mortality helpers now live via `dailyMortality` (`livestock-tick-helpers.ts:416-424`) and `reserveQualityReport` observation (`observe-alerts.ts:1342-1381`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05 → F-06 → F-07.
