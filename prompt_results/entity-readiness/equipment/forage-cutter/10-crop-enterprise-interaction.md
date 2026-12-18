# Stage 10: Interaction with the crop and enterprise served

**Stage verdict: Partially functional.** Evidence classes: **source-verified**, **committed-artifact**. No runtime probe. See [FG-FORAGE-STORAGE (Medium)](findings-and-fixes.md#fg-forage-storage-medium).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_forage` (schedule/test/budget/status/sell), `createHarvestWorkOrder`, `createTerminateWorkOrder`, `plant_intercrop`/`terminate_intercrop`. |
| Reachable | PASS | `forageCutBlockReason` and `isForageCropId` gate mowing; crop scope enforced at activation/dispatch (stage 3). |
| Executed | PASS | `applyForageWorkOrderCompletion` and `applyFieldOperationCompletion` book mow, rake, bale and cover termination into state. |
| Effective | PARTIAL | Early-cut 1.08, −0.015/day to 0.75 floor, 0.85 rain haircut and cover N/residue are persisted; full storage blocks only bale intake, not the mow/rake order. |
| Observable and recoverable | PASS | `buildObservation` publishes `earlyCutPremium`, `priceFactorNow`, `rainPriceFactor`, `cutWindow`, windrow projections with `rainRiskDays`, and `enablingTool: manage_forage`. |
| Settled and durable | PASS | Provenance lot + ordinary `hay` inventory minted once; `sellSpotLot` synchronizes quantity and occupancy; post-invoke invariants. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; quality arithmetic source-verified. |

## Complete trace

- **Public tool/action & schema:** `manage_forage` (`registry-work-order-forage.ts#forageToolEntries`), `createHarvestWorkOrder` (`registry-work-order-harvest.ts`), `createTerminateWorkOrder` (`registry-work-orders.ts`), `terminate_intercrop` (`intercropping.ts`), `sell_forage`.
- **Registration / availability:** all in `TOOL_REGISTRY` once; forage work orders are proposals with an `activate_work_order` hint until bound (`maybeActivateCropWorkOrder`).
- **Handler / engine mutation:** `applyForageWorkOrderCompletion` (`forage.ts` line 1310) routes `mow_forage` → `beginForageCut` (line 1323), `rake_forage` → +2 quality points (line 1340), `bale_forage` → `baleForage` (line 1369). `applyFieldOperationCompletion` (`crop-operations.ts` line 1621) applies `terminate_cover` through `applyCoverTermination` and `terminateIntercrop` (line 1636).
- **Quality / price math (source-verified):** `FORAGE_CROPS` (`forage.ts` line 73): alfalfa quality 92, 6,000 kg/ha; cover mix 70, 4,000 kg/ha. `foragePriceFactor` (`harvest.ts` line 574): day 0 = `FORAGE_EARLY_PREMIUM` 1.08, later `max(0.75, 1 − delay×0.015)`, rain ×0.85; `forageGradeAfterRain` drops one grade. `baleForage` (`forage.ts` lines 1033–1076) computes value/kg from persisted `cutDay`, `rainHits`, `qualityPct` and moisture: no caller-supplied economics. `terminateIntercrop` (`intercropping.ts` line 427) banks the catalog N credit via `applyNutrients` and returns 60% of biomass as residue.
- **Scheduler / Night caller:** `advanceForageNight` (`forage.ts` line 773) cures windrows on the `forage` stream, applies rain hits to windrows (`rainHits`/quality), spoils stored lots on `forage.spoilage`, reconciles provenance and resolves lab results; called from the shared night domain pass. `applyCalibrationConsequences` applies mower/baler quality debits at Night (stage 5).
- **Observation:** `buildObservation` (observe.ts lines 568–595) publishes the early-cut and rain factors, a 3-day `forageCutWindow`, and `projectForageWindrows` rows with moisture band, `daysToBaleWindow`, `rainRiskDays`; `forageAlerts` reports ready/rain/combustion/cover state.
- **Persisted state / invariants:** `extendedSystems.forage.fields/lots/tests/budget`, field `intercrop` termination stamp, soil N and residue, inventory `hay` lots; `assertForageState` in `state/invariants-extra.ts` and dispatcher post-invoke invariants.
- **Ledger / NAV:** bale lot value flows into inventory; `sellSpotLot` is the cash authority and synchronizes forage quantity and storage occupancy; every posting is keyed by order id so a replayed completion cannot double-charge.

## Entity-specific checks

- Cutting outside `[alfalfa, cover_mix]` is refused at booking/activation/dispatch (`UNKNOWN_PRODUCT`, `CROP_SCOPE_MISMATCH`); a second cut of the same stand in one crop-year is refused (`forageFieldCutThisYear` guard), and normal harvest after a forage cut is refused (`registry-work-order-harvest.ts`).
- Early-cut timing and rain-on-windrow haircuts are booked from persisted windrow state into the bale lot and survive `runTick` into sale settlement because the lot value is recomputed from persisted stamps, not a caller label.
- Cover-mix termination banks N and residue through `terminateIntercrop`; `intercropFactor` competition ends after 60 days.
- **FORAGE-01 caveat:** because `storageCapacityAvailable` gates `baleForage` intake and `storageIntakeRuleReadout` explicitly states mow/rake carry no storage gate, an agent can spend mowing/raking hours and fuel on forage that cannot be stored. The refusal (`STORAGE_FULL`) is specific and non-destructive and leaves the windrow intact, so the failure mode is bounded but the order is not blocked up front.

## Findings

- **FG-FORAGE-STORAGE (Medium)** — full storage blocks bale intake, not the mow/rake order (carried forward from the prior audit; source re-verified, not re-probed).
- Back to the [pack index](README.md).
