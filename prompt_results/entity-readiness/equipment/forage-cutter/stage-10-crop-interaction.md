# Stage 10 — Interaction with the crop and enterprise served

Verdict: **Partially functional**. Rain-on-windrow haircuts persist through Night and reach lot value, and cover termination books biomass N. The advertised 1.08 early-cut premium and the 3-day dry cutting-window helper have no live callers; `cover_mix` — half of the cutter's advertised crop scope — silently no-ops on a mow work order, and the cutter's `terminate_cover` work-order path bypasses `terminateIntercrop`.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `manage_forage`, `terminate_crop`, `sell_forage`, `get_field_status`, `get_observation` |
| Reachable | Partial | `manage_forage schedule` rejects `cover_mix` at creation (`UNKNOWN_PRODUCT`) despite catalog scope |
| Executed | Partial | Mow/rake/bale settle through `applyForageWorkOrderCompletion`; harvest quality through `harvestQualityOverlay` |
| Effective | Partial | Rain quality loss and storage spoilage persist; early-cut premium never reaches lot value or cash |
| Observable + recoverable | Partial | `forageAlerts` reports ready/rain/cover; premium, forecast window and next enabling tool for bale not published |
| Settled + durable | Pass | Baled lots post storage cost and mint inventory; quality survives `runTick` into `sell_forage` |
| Repeatable + economical | Partial | A second cutting cycle works for alfalfa; cover-mix cycle cannot start |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| 1.08 premium and rain price factor defined | `harvest.ts:377-408` (`FORAGE_EARLY_PREMIUM`, `foragePriceFactor`, `forageGradeAfterRain`) | no live caller anywhere in `src/` (grep) | source-verified |
| Bale price from quality only | `forage.ts:476-495` | `basePrice=18¢/kg × qualityPct/100 × moistureFactor × salvageFactor` | source-verified |
| Rain haircut on windrow | `forage.ts:304-333` (`advanceCuring`) | rained day: moisture +9, quality −6, rainHits+1 | source-verified |
| Night caller | `forage.ts:335-445` (`advanceForageNight`) and shared night domain pass (`labor-system.ts#runNightDomainPasses`) | cures, spoils stored lots, resolves RFV tests | source-verified |
| Quality survives into sale | `forage.ts:402-425` revalues lot on RFV; `markets.ts:507-519` `sell_forage` prices from `testedRfv` and catalog price | sale path ignores caller price | source-verified |
| Harvest quality overlay for alfalfa | `crop-quality.ts:439-451` via `crop-completion.ts:905-912` | `alfalfaForageQuality` uses stand age, cumulative quality, delay; rainDamagePct omitted (defaults 0) | source-verified |
| Cover termination N | `crop-operations.ts:962-998` (`applyCoverTermination`) | uses `coverCropNitrogenCredit(biomassKgHa)`; removes stand, adds residue | source-verified |
| `terminateIntercrop` bypass | `intercropping.ts:354-402` | only called by intercrop tool path, not by `terminate_cover` work-order completion | source-verified |
| cover_mix mow no-op | `forage.ts:29-36,42-44,608-618` | `FORAGE_CROPS` has only `alfalfa`; mow returns state unchanged | source-verified |
| Observation | `observe.ts:310-319`; `observe-views.ts:2146` (`forageAlerts`) | eligibleCrops=[alfalfa], windrow alerts, rain alerts; no premium/forecast | source-verified |

## Full trace

1. **Public tool/action + schema.** `manage_forage({action:'schedule',operation:'mow_forage'|'rake_forage'|'bale_forage',cropId:'alfalfa',storageId})`; `manage_forage({action:'test'|'budget'|'status'})`; `terminate_crop`; `sell_forage({product:'hay'|'silage',quantityKg,lotId})`; state reads via `get_observation`.
2. **Registration/availability.** `forageToolEntries` order 24.85 (`registry-work-order-forage.ts:29-171`); `sell_forage` order 51.9 (`registry/markets.ts:438-519`).
3. **Handler.** `manage_forage schedule` validates operation and `isForageCropId`, then `createOperationWorkOrder` with `effectData.kind='forage_field'` (`registry-work-order-forage.ts:48-66`); completion routes through `applyFieldOperationCompletion` (`crop-operations.ts:1021-1034`).
4. **Engine mutation.** `beginForageCut` creates windrow and zeroes `forageKgHa` (`forage.ts:237-302`); `advanceCuring` updates moisture/quality/rainHits nightly; `baleForage` mints forage + `hay` lots; `applyCoverTermination` banks N and residue.
5. **Scheduler/Night caller.** Work-order completion at scheduler close; `advanceForageNight` in shared Night domain pass so owner-only farms also cure hay.
6. **Persisted state + invariants.** `extendedSystems.forage` fields/lots/tests/budget; `assertForageState` (`invariants-extra.ts`); inventory lots with `storageQuality`/`testedRfv`.
7. **Observation/alert.** `forageAlerts` → `buildObservation`; `manage_forage status` shows cure advice, bands, lab turnaround; rain and ready alerts.
8. **Ledger/NAV settlement.** `baleForage` posts storage cost; `sell_forage` uses `sellSpotLot` with catalog/RFV price; inventory value counted in NAV (`scoring.ts:452-460`).
9. **Evidence class.** Source-verified; no runtime probe.

## Findings

- **FC-03 (High):** `foragePriceFactor` (1.08 premium / delay discount / 0.85 rain haircut) and `forageCutWindow` have no live callers; the cutter's headline premium never settles.
- **FC-05 (High):** `cover_mix` mow silently no-ops and `manage_forage` refuses it, contradicting the catalog crop scope.
- **FC-10 (Medium):** out-of-scope crops are not refused at the bound-implement level for mow/rake/terminate; harvest quality drops `rainDamagePct` (0) so the rainfall haircut in `alfalfaForageQuality` is never fed for a rained alfalfa harvest.
- **FC-06 (Medium overlap):** storage capacity does not constrain how much cut forage can be accepted.
