# Stage 6 - Settlement

Question: do the extreme's effects flow into harvested bushels, revenue, and any disaster assistance where applicable?

## Bushels

The only settlement path for a dome is the flowering quality channel:

`impactBandMidpoint` -> `evaluateCropKillGates.floweringHeatFactor` -> `thermalQuality` -> `dailyQualityProduct` -> `qualityHistory` -> `seasonQualityIndex` -> `cumulativeQuality` -> `biologicalYieldPerAcre` / harvest yield (`phenology.ts`, `yield.ts#harvestedYield`, `crop-completion`). A stand killed by the per-crop heat gate settles as `failed` with `cumulativeQuality` capped at 0.02, i.e. near-zero yield.

Nothing else in settlement reads a dome record: no ledger posting is made for the event (unlike fire, which posts repairs), no grade or moisture term changes, and `tMaxUpliftC` reaches no consumer (HD-01).

## Revenue

Revenue is harvested quantity times the state-derived sale price (`marketing-channels`, `markets.ts`). The dome changes revenue only through reduced bushels; it does not change grade, price, or a buyer term. There is no dome-specific sale path or premium.

## Disaster assistance

`disaster-aid.ts#FORAGE_DISASTER_EVENTS` is `[drought, flood, winter_storm, forage_failure, heat_wave, cold_snap]`. `heat_dome` is absent (HD-07), so a feed/grazing loss caused by a dome cannot be filed even though a generic `heat_wave` can. The compound campaign maps its `heat_wave` step to the `heat_dome` event id (`CAMPAIGN_STEP_EVENT_IDS`), so even the scripted heat campaign produces an id that is not aid-eligible.

Generic crop insurance is not dome-aware: an APH shortfall at year end is the only assistance channel, and it is not linked to the event. No `heat_dome` marker, indemnity rule, or prevented-planting path exists.

## Livestock and apiary

The catalog and the calibrated band say livestock/apiary are affected, but no settlement consumes the dome: livestock mortality/health and apiary forage settle from weather and state, not from `state.events` (HD-06).

## Ledger / NAV

`scoring.ts#environmentalQualityBreakdown` has no dome bucket. The event itself moves no cash, so any NAV effect is indirect through yield and inventory.

## Stage verdict

Partial. The dome settles through flowering yield loss only, and only for surviving flowering stands; no disaster assistance exists, and the advertised livestock/apiary settlement is absent.
