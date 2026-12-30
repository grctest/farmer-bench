# Gate 10 — Repeatable and economical

Gate question: does a second three-cut season terminate without harness faults; do guard paths fail
safely; and is support-cost evidence separate from economic viability?

Run identity: seed `1` (repeats `2`, `3`), `standard`, `full`/`herd`, `baseline`, `pragmatist`,
365 days (730 for the repeat-season row). Evidence: `source-verified` unless marked.
No runtime probe was authorized, so no realised economic result is claimed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | full sequence: `plant_field` → hive/water/N → `harvest_field` ×3 → `manage_storage action=hold_flowers` → `sell_direct`/`settle_florist_demand` → `disposeFlowerLot`; year rollover through `end_day`/Night |
| Registration / availability predicate | per-tool phase gates; `settle_florist_demand` `phase M/A/E`; `harvest_field` requires readiness; cooler required at completion |
| Handler | `applyFlowerHarvestCompletion`, `harvestZone`, `settleFloristDemand`, `advanceFlowerEnterpriseNight`, `advanceFieldCrop` |
| Engine mutation | three cut cycles; each non-final reset; final cut clears stand + `fieldHistory`; `flowerCutting` renewal at day-365 Night |
| Scheduler / Night caller | `agronomy.ts` crop tick + kill gates; `advanceStoredCropQuality`; `advanceFlowerEnterpriseNight`; `postFlowerCoolerOperatingCost` |
| Persisted state | `flowerCutting`; `fieldHistory`; `inventory`; `flowerDemand.settlements`; `flowerCutLabour`; `structure` |
| Observation / alert | field view, budget, cooler alerts, expiry/settlement notices |
| Recovery action | hive, irrigation, N, cooler build/repair, replant, disposal |
| Buyer / disposal gate | florist/cull channels, demand cap, cooling gate, `persistedFlowerSaleGrade` |
| Ledger / NAV settlement | cash/crop_sales, labor/cash, utilities/storage/cash, losses/cash; `scoreFarmRun` NAV |
| Exact source symbols | `FLOWER_COOLER_BUILD_SPEC` (`infrastructure-assets.ts:399`), `flowerCoolerOperatingCostCents` (`:796`), `flowerCoolerAllocation` (`flower-enterprise.ts`), `flowerEnterpriseBudget` (`:808`), `flowerDemandRolloverSnapshot` (`:780`), `advanceFlowerEnterpriseNight` (`:1001`), `scoreFarmRun` (`scoring.ts`) |
| Evidence class | `source-verified`; catalog facts `committed-artifact` |

## Repeatability / guard-failure proof

| Path | Result |
|---|---|
| Three-cut season | Cut 1 (window 1) → non-final reset; cut 2 (window 2) → non-final reset; cut 3 (window 3) → final cut clears stand + writes history |
| Fourth cut attempt | `cutsThisYear >= expectedCutsPerYear` → readiness rejects before any mutation |
| Failed stand | `stage:'failed'`; readiness rejects; terminate/replant needed |
| No cooler at cut | completion queues the order with `COOLING_REQUIRED`, stand intact, no lot minted |
| Second season | new planting creates a new `flowerCutting`; old `flowerDemand.settlements` remain keyed to the old year |
| Replay | `onceKey`/`flowerCutPostingKey`/`settlement key` prevent double posts; notices upsert by id |
| Guard failure | `flowerHarvestReady` and cooler gates use explicit codes; completeness assertions throw `TypeError` (harness error) only for impossible internal states (e.g. pin a stand with no cutting plan) |

## Support-cost evidence (separate from viability)

Source arithmetic (not a runtime result):

- Flower cooler build: 400,000 c (`FLOWER_COOLER_BUILD_SPEC.costCents`), 24 owner hours.
- Cooler operating cost per night at 3.5 °C / 92.5 % RH from `flowerCoolerOperatingCostCents`:
  - temperatureLoad = 1 + (10 − 3.5) × 0.1 = 1.65 → energy = round(900 × 1.65) = 1,485 c;
  - humidityLoad = 1 + (92.5 − 80) / 100 = 1.125 → handling = round(200 × 1.125) = 225 c;
  - total ≈ 1,710 c per day. `postFlowerCoolerOperatingCost` charges this every Night for
    `flowerCoolerStructures(state)` regardless of occupancy (including winter with no flowers held).
  - Annualised: ≈ 624,150 c ≈ 6,241.5 currency units per year at the published provisional magnitudes.
- Cut labour: per field/crop/year/cut via `flowerCutHoursForAcres` + wage; value factor
  `flowerCutHoursValueFactor` clamped 0.5–1.
- Sale: 900 c/bunch catalog reference × grade discount × channel premium; demand cap 120–480 / crop-year.
- Seed: 18,000 seeds/ac × band; 5,400 bunch/ac ceiling × 0.86 final stand fraction.

This is a **cost-stack exercise**, not a viability verdict: no fixed-seed probe was authorized, and
the provisional (estimate/low) magnitudes plus the year-round cooler charge mean the economics
cannot be claimed.

## Gaps / caveats

- **F-07**: a second season can reuse a carried annual stand and get a fresh 3-cut allowance, so a
  730-day "second three-cut season" is not necessarily a fresh planting.
- **F-08**: the direct channel bypasses the seeded demand cap, so realised revenue can exceed the
  published demand ceiling.
- **F-02/F-03/F-04**: demand-cap period, pollination grade and Sclerotinia settlement gaps affect
  realised economics.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: **Partially functional** (technical); **Not verifiable** (economic result).
