# Gate 5 — Persistent

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days and 730 days for year-boundary claims. Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage` `hold_flowers`, `settle_florist_demand`, `sell_direct`, `end_day`; save/load through the persistence surface. |
| Registration / availability predicate | `TOOL_REGISTRY` (`registry.ts:844`); phase gates unchanged across years. |
| Handler | `harvestZone` (`crop-zones.ts:1229`), `appendZoneHistory` (`:1489`), `withFieldHistoryOncePerCropYear` (`field-history.ts:444`), `flowerCutCycleForYear` (`phenology.ts:381`), `settleFloristDemand` (`flower-enterprise.ts:470`), `advanceStoredCropQuality` (`crop-quality.ts:1264`). |
| Engine mutation | History rows written once per crop-year (whole-field at the final cut) or per cut (zones), then bounded to four; cut counter reset at year advance; cull grade and flower-quality snapshot written in place; demand records appended. |
| Scheduler / Night caller | Day-365 Night normalisation (`crop-completion.ts:1880-1895`), Night storage decay (`agronomy.ts:2196`), Night settlement notices (`labor-system.ts:534`). |
| Persisted state | `fieldHistory`, `zoneHistories`, zone `priorCropHistory`, `cropStand.flowerCutting`, lot `grade`/`storageQuality.flowerQuality`, `extendedSystems.flowerDemand.settlements`, `flowerCutLabour.postings`, `harvestSummaries`, cooler stamps. |
| Observation / alert | Enterprise budget by year (`flower-enterprise.ts:793-925`), inventory flower rows (`observability.ts:342-369`), expired-lot notices (`flower-enterprise.ts:1007-1018`). |
| Recovery action | Rotate successor, sell/dispose cull, re-cool, settle within a later year's cap. |
| Buyer / disposal gate | Grade and cooler-failure truth at every outlet (`flower-quality.ts:235-250`, `infrastructure-assets.ts:554-576`). |
| Ledger / NAV settlement | Cash and receivables per year; lot `valueCents` and growing-crop value at the scored mark (`scoring.ts:771-773`, `:1490`). |
| Exact source symbol | `crop-zones.ts#assertFlowerCutRolloverReplay` (`:1137`); `flower-enterprise.ts#flowerDemandRolloverSnapshot` (`:765`, no live caller); `harvest-summary.ts#HARVEST_SUMMARY_RETENTION_YEARS`. |
| Evidence class | source-verified; committed-artifact for the documented rollover renewal (`lat.md/flowers.md`). |

## What survives (pass)

- **Rotation history.** Zone cuts append one row per cut and mirror into `zoneHistories`, deduped by `cropId:yearIndex` and bounded to four seasons (`field-history.ts:593-622`); whole-field history is written once per crop-year at the final cut (`crop-completion.ts:1616-1625`). Successor rotation reads see the prior flower season in year 2.
- **Failed stand.** A kill sets `stage: 'failed'` and a bounded quality floor (`crop-zones.ts:760-773`, `crops` kill gates); the state stays failed across ticks and years until terminated or replanted.
- **Cull grade and flower quality.** The lot grade and snapshot are written in place by Night decay and settlement and are never silently upgraded (`flower-quality.ts:187-208`; `settleFloristDemand` leftover is stamped `cull`, `flower-enterprise.ts:591-611`).
- **Demand settlements.** Records carry `yearIndex` and are kept indefinitely; headroom filters the current year (`flower-enterprise.ts:454-467`), so a new year starts with a fresh cap while old settlement history remains auditable. The exported `flowerDemandRolloverSnapshot` has **no live caller** and is not an implemented consequence; persistence rests on the retained state itself.
- **Cooler stamps.** `storageStructureId`, `holdingTempC`, `holdingRhPct`, `storedYearIndex/Day` and `lastFlowerDecayOrdinal` persist on the lot.

## Year-boundary defects

1. **The cut counter is deliberately renewed at day 365.** `flowerCutCycleForYear` resets `cutsThisYear` and re-anchors the cycle when the year advances (`phenology.ts:381-393`), and `advanceFieldCrop` applies it at the day-365 Night (`crop-completion.ts:1880-1895`); the replay assertion pins that the plan and windows are not lost (`crop-zones.ts:1137-1180`). `lat.md/flowers.md` documents the renewal. The prompt's "no reset of cut counter" expectation is therefore **not** what the engine does, and the stand is annual (`stand_life_years: 1`) with no age expiry for annual stands (`agronomy.ts:1413-1418` expires perennials only). A stand that survives winter can take four more cuts in year 2 from one planting. Frost at the provisional 2 °C hardiness (`weather.ts:76`) is the only bound. See F13.
2. **The renewal inflates the final growing-crop NAV.** `growingCropValueCents` values the stand at `currentCutValue × (expectedCutsPerYear - cutsThisYear)` (`crop-valuation.ts:61-66`); after the day-365 reset this is a full new season on a one-year stand at the scored mark. See F13.
3. **Unprorated cull value persists.** A partially settled lot keeps the original `valueCents` while its quantity shrinks and its grade drops to `cull` (`flower-enterprise.ts:588-613`), and a cull lot never loses value through later decay (`crop-quality.ts:1339-1362`), so the inflated value survives to the year-end NAV unless the agent sells or disposes it. See F5.
4. **Whole-field cold-chain stamps persist even when the cooler is gone.** The stamps are not tied to a structure (`crop-completion.ts:1542-1549`), so the "held" state survives cooler failure and sale without re-verification. See F2.

## Verdict

**Partially functional.** Rotation memory, failed stands, cull grades, demand settlements and cooler stamps persist as documented. The cut-counter renewal is a documented reset that the prompt expects not to happen, the annual stand has no age expiry, and an unprorated cull value persists into NAV.
