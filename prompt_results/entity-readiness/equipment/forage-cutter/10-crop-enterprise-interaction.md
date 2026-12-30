# Interaction with the crop and enterprise served.

## Scope

The cutter's value comes from the 1.08 early-cut premium, rain haircuts on curing hay, windrows and from terminating a cover mix for biomass N and residue. Verify `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` actually book early-cut timing, rain-on-windrow haircuts and `terminateIntercrop` cover state, and that `buildObservation` reports the premium, the rain risk and the next enabling tool. Check cutting outside the alfalfa or cover-mix scope or after the quality window is consequential or explicitly refused, and that the quality effect survives `runTick` into sale settlement.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified).** The early-cut premium, rain haircut, curing, baling, cover termination and observation readout all consume persisted state and survive the tick into sale valuation.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Early-cut premium 1.08 | `src/farmbench/engine/harvest.ts#FORAGE_EARLY_PREMIUM` = 1.08; `#foragePriceFactor({daysDelayed:0, rainedOn:false})` = 1.08 | source-verified | Confirmed |
| Delay decay 0.015/day to 0.75 floor | `#foragePriceFactor`: delay 0 ? 1.08 : `max(0.75, 1 − delay×0.015)` | source-verified | Confirmed |
| Rain haircut 15% | `#foragePriceFactor`: `rainedOn ? 0.85 : 1`; used in `forage.ts#baleForage` from `windrow.rainHits > 0` | source-verified | Confirmed |
| Windrow creation & curing | `src/farmbench/engine/forage.ts#beginForageCut` builds windrow (moisture from weather, quality from baseQuality × stand quality); `#advanceForageNight` cures: `rainHits` incremented when `precipMm > 1`, moisture +9, quality −6 (and −1 when >30% moisture) | source-verified | Rain/consequence persists |
| Baling consumes quality/moisture | `#baleForage`: `settledQuality = windrow.qualityPct × qualityFactor`, moisture discount, salvage factor, `foragePriceFactor`, `valueCentsPerKg` floored at 6¢; `quantityKg` scales by quality | source-verified | State-derived price, not caller |
| Machine condition in bale quality | `#forageBaleQualityFactor(quality)` (0.75–1 from condition & completed fraction) applied at completion via scheduler `forageQuality` seam | source-verified | Worn mower cannot mint premium |
| Cover termination | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (`terminate_cover`) → `applyCoverTermination` → `src/farmbench/engine/intercropping.ts#terminateIntercrop`; N credit from `cover_mix.json` | source-verified | Biomass N + residue booked |
| Observation reports premium, rain risk, next tool | `src/farmbench/engine/observe.ts#buildObservation` forage block: `earlyCutPremium`, `priceFactorNow`, `rainPriceFactor`, `cutWindow`, `windrows` (with `rainRiskDays`, `enablingTool: manage_forage`) | source-verified | Pre-commit disclosure |
| Quality survives tick to settlement | `advanceForageNight` on Night; lots persist in `extendedSystems.forage.lots`; `sell_forage` / `settledLotPriceCents` read persisted value | source-verified | No re-derivation from caller labels |
| Out-of-scope / late consequences | Cross-scope refused (`CROP_SCOPE_MISMATCH`); late cut charged through delay factor and moisture/quality drift | source-verified | Consequential or refused |

## Full trace

- Public tools: `manage_forage` (`schedule` mow/rake/bale, `status`, `test`, `budget`), `terminate_intercrop`, `get_field_status`.
- Registration: `forageToolEntries` (`order 24.85`), `intercroppingToolEntries`.
- Handler → engine: `createOperationWorkOrder` (forage) → scheduler completion → `applyFieldOperationCompletion` → `applyForageWorkOrderCompletion`.
- Scheduler/Night: `advanceForageNight` in `createLaborSystem` nightly pass; `forageAlerts` feeding `buildObservation`; `sellSpotLot` sync on sale.
- Persisted state: `ForageState.fields` (windrow: cutDay, moisturePct, qualityPct, rainHits, status), `lots`, `field.lastForageCutYearIndex`.
- Invariants: `src/farmbench/engine/state/invariants-extra.ts#assertForageState`.
- Ledger/NAV: storage cost on bale (`pay`), sale proceeds via inventory sale path.

## Notes

- `mow_forage` completion books the windrow from the stand and a `forage_cutter` cut; the `harvest_crop` path (used when mower is mounted as attachment for `harvest`) also books alfalfa quality via `forageMaturityFeedFactor` and `harvestQualityOverlay` (source-verified).
