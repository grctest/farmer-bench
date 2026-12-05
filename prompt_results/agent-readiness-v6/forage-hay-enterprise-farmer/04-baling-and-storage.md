# Stage 4 — Baling and storage

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Tool / action | Registration | Handler → mutation | Scheduler caller | Persisted state & invariants | Observation | Ledger / NAV | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|
| `manage_forage action=schedule operation=bale_forage` (+ `storageId`, default `barn`) | order 24.85; windrow must exist (`PREREQUISITE`, enabling `manage_forage`); acreage/crop must match windrow | Completion `baleForage` (`forage.ts:908`): severe-moisture gate ≥22% → `WET_BALING_COMBUSTION_RISK`; not-ready refused unless salvage (`rainHits≥2` or `qualityPct≤60`); lot-record cap 24; capacity gate per storage kind (`FORAGE_STORAGE_CAPACITY_KG` barn 60 000 / field 25 000 / bag 35 000 / bunker 80 000 kg) → `STORAGE_FULL` with `nextStorage`/`enablingTool` | Scheduler bale-block handling (`scheduler/index.ts` lines 2352–2371): typed `FORAGE_BALE_BLOCKED` notice → `requeueBlockedWorkOrder` + `reverseWorkOrderCosts` — windrow retained, costs reversed | Provenance lot (canonical id seam, `lotSequence` monotonic) **plus** ordinary inventory lot (`productId 'hay'`, unit `kg`, `storageQuality{handlingClass:'forage', nightlySpoilageOwned:true, storageLossPct: monthly/100, …}`); windrow status `baled`; `assertForageState` one-to-one provenance↔inventory mapping | Status lots; `forage:combustion:*` alert | Storage cost `quantityKg × costCentsPerKg` (barn/field 0, bag 2, bunker 1) via `pay`; inventory value `qty × valueCentsPerKg` (base 18 ¢/kg × quality × moisture × salvage × delay/rain pricing factors, floor 6) enters NAV inventory bucket once | source-verified | Partial (F23-02) |
| Night spoilage/combustion | — | `advanceForageNight` lot pass: daily loss `monthlyLossPct×(moisture>22?1.6:1)/100/30`, `lossKg = floor(tracked × rate)` consumed via `consumeInventoryQuantity`; wet lots draw combustion on `forage.combustion` stream (≤20% share, balanced `losses`/`inventory` posting + notice); quality −1 on a rate-probability roll, −2 if heating | `runNightDomainPasses` (labor tick, night only) | `quantityKg` reconciled to held inventory; depleted lots pruned that pass | Combustion notice with recovery text; status alerts | Combustion loss posts balanced entry; ordinary spoilage is quantity-only (no ledger debit — book value falls with quantity via inventory consumption) | source-verified | Partial (F23-02) |

## Trace

Bale quality is settlement-derived twice: windrow quality (stand, rain, cure) × work-order quality factor `forageBaleQualityFactor` (machine condition × completed fraction, floored 0.75) × baler-calibration loss, applied once to both price and quantity (`quantityKg = ha × cutYieldKgHa × 0.85 × qualityFactor × salvage?0.7` then floored). For alfalfa the inventory lot also carries a grade from `harvestQualityOverlay` capped by `baleMustinessGradeCap` — the same grade language the graded harvest loop uses, so `sell_forage`/`sell_spot` price identical provenance.

**F23-02 (spoilage floor)**: for the default `barn` (0.5%/month → 0.000167/day), `lossKg = floor(quantityKg × rate)` is 0 for every lot under 6,000 kg — i.e. essentially every small-farm bale. Quantity spoilage in a barn is therefore exactly zero while the paired quality decrement fires with probability = daily rate (~0.017%/night). The agronomy-side forage branch in `advanceStoredCropQuality` computes a fractional cumulative `targetLoss` but, because `nightlySpoilageOwned:true`, applies **no** quantity change there — the floored Night pass is the only quantity writer. Field-stack (4%/month) and bag/bunker lots above ~750/1,800/3,000 kg do lose whole kg. Storage choice thus silently matters far less than the published bands promise.

Salvage and block recovery are genuinely recoverable: a blocked bale keeps the windrow, reverses work costs, and the notice carries `blockedCode`/`resumable`/`enablingTool`; rebooking with a different `storageId` or after further curing is the named path.

## Gate verdict: Partial

Exposed ✓ Executed ✓ (completion + Night) Effective ✗ for barn spoilage quantity (F23-02) Observable ✓ Settled ✓ (storage cost once; combustion balanced) Durable ✓ (one-to-one invariant; year rollover uses ordinals).
