# 22 — Livestock, Dairy, Bees (remaining wiring + calibration)

Merged best-concept items: M8-01/02/03/04 remainder, M8-05 remainder, M8-06 remainder, M8-10 remainder, M8-13 remainder,
M2-05 layer remainder, manure costing (M5-05 edge), tank-temp + mitigation follow-ups from the 2026-11-12 wiring wave.
Lane: coding. Calibrated curves/rates live in [10](10-external-review-queue.md).

## Owned files (exclusive)

`engine/livestock*.ts`, `dairy-operations.ts`, `bees.ts`, `apiary-*.ts`, `grazing.ts`, `housing*.ts`,
`breeding*.ts`, `health*.ts` (livestock), `nutrition*.ts`, `processing*.ts`,
`tools/registry-livestock*.ts`, `tools/registry/animal-care.ts`, `tools/registry/housing.ts`,
`tools/registry-livestock-bees.ts`, `catalog/data/animals/*`.
Tests owned: `*livestock*`, `*dairy*`, `*apiary*`, `*bees*`, `*housing*`, `*grazing*`, `*manure*`, `*husbandry*`,
`*nutrition*`, `*cohort*`, `*welfare*`, `*reproduction*`, `*evidence-leases-bee*`.

## Already wired (do not re-do — regression risk)

Tick dairy yield (+feed term), winter rations, feed-hazard gating, breeding/`cullValueCents` gates, `shouldDryOff`,
milk-gate unification (`milkAndBlock`), bee condemnation + standing + feed ETA, `restPaddock` (grazing version),
mineral write path, withdrawal gates, auction/direct-channel pricing, housing/grazing tick (density, bedding, raid/outbreak),
disposal compounding. Deleted as dead: `salePathSettlementCents`, `deferredPaymentDay`.

## Done 2026-11-12/13 (verified in tree + tests green)
- A. Graded tank-temperature gate: `dairyTankTick` persists `tankTempC`, cooler-failure events warm the tank, milk scales with the graded dump share + dump notices (livestock.ts tick). Tick `coolerFailure` path now feeds the graded gate.

## Tasks

### B. Mitigation loops (helpers exist, no loop closed)
BCS trend tracking, mineral balance charts, feed-hazard lot triggers, heat/cold-stress mitigation (shade/water/housing).
Close at least: thermal-index → mitigation action → measurable outcome; mineral readout → deficiency setter already exists,
add the balancing consumption. Size M.

### C. Market + product depth (honey grades partially wired to foundation inspect readout 2026-11-13; rest open)
Auction bid variation/fees, honey grades (engine helpers + inspect readout exist), extraction labor, dry honey storage (`dryStorageSuitability` exists, no tool path), colony repositioning (`repositionCost` exists, `reposition` action exists — verify end-to-end), calibrated forage
weather, buyer standing effects, external field geography, event/lifecycle acceptance (M8-06 remainder). Size M–L.

### D. Enterprise depth
Species-specific rations, product grades/cold-chain/spoilage, reproduction/disease (M8-02/03/05 remainder); pasture
capacity per AU refinement, silage quality scoring, daily feed allocation integration (M8-04 remainder); layer
feed-index + enterprise coverage (M2-05 remainder). NOTE 2026-11-13: `winterRationForHousing(silageQuality?)` is wired
but the tick passes nothing — no silage-test tool persists a score. Add the `silage_test` tool (sample → score into
state) or record wont-wire. Size S. Layer remainder + full enterprise depth: Size L.

### E. Manure economics (explicitly `not_modeled` today)
Handling cost, equipment/time, later organic-N release, frozen/snow-cover detection, setbacks. Needs state + tick + tool
changes; keep behind the existing manure path (no behavior change to current postings until calibrated). Size M.

## Duplicate log (decided 2026-11-12 — do not reopen)
- `milkAndBlock` unified; tick `coolerFailure` stays until task A.
- `saleGateForHerd` complements `checkLivestockSaleAllowed` (both live, different granularity).
- `feedHazard` (lookup) vs `feedHazardHealthFactor` (gate): gate is wired; lookup stays read-only.
- `penManureZoneSpread`/`penManureKgPerDay` dead entry-point: leave (grazing zone work references it) or delete with tests — your call, record it.
- `dairyPerCow` vs `dailyMilkKg`: same math, different surface (kg vs lb + inspect path). Leave.

## Acceptance
Owned tests green; `tests/golden` green; no zero-animal/no-op state drift.
