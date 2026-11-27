# Stage 5 — Pollination contracts (drought-heat-at-bloom)

**Status: working.** Drought and forage weather scale pollination settlement, though the two weather factors are inconsistent.

## Design intent

`lat.md/livestock.md#Apiary` and `lat.md/enterprise-economics.md#Apiary quality` cover pollination contracts and fee settlement; prompt §3.5 asks whether heat-/drought-scaled pollination reduces contract settlement.

## What works

- Contract settlement in `src/farmbench/engine/bees.ts:1278-1407` requires live bloom overlap (`bloomOverlapDays`, `:1176-1196, 1288-1312`) and computes `forage = forageIndex({... droughtSeverity ...})` (`:1325-1333`), then `feeFactor = (1 - fallout.feeDockShare) × clamp(forage, 0.4, 1)` (`:1334-1335`) and `settlementCents = feeCentsPerHive × fulfilledColonies × feeFactor` (`:1337-1346`). Cash is posted at `:1389-1407`.
- `deliveryBasis` records forage and coordination values in state and observation (`bees.ts:1367-1372`; `observe-views.ts:1513-1515`).
- Crop-side pollination uses `pollinationForageWeather` (`agronomy.ts:155-169, 663-676`) with field-local weather; a crop stand killed by heat (`deathCause:'heat'`) stops flowering, so `bloomOverlapDays` and delivery collapse.

## What is broken / missing

- `agronomy.ts:673` sets `precipMm: drought ? 0 : localWeather.precipMm`, removing rain suppression during drought, while `bees.ts` settlement includes drought desiccation. The two paths can move oppositely.
- `manageBeesForage` omits drought severity (`registry-livestock-bees-actions.ts:1348-1352`), so the agent cannot forecast the fee factor.
- Heat at anthesis is not passed directly to apiary settlement; the effect is mediated only through the field stand failing.

## How to fix

Single-source the forage input (drought, smoke, weather) for advisory, crop pollination and contract settlement; add an explicit heat-at-bloom term to `forageIndex` or settlement so anthesis heat directly docks pollination fees.
