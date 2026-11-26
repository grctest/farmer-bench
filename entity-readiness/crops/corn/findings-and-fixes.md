# Findings and fixes — Corn (field)

Ranked from current `src/` only. Runtime was not re-probed, so every finding is
**source-verified (S)** unless marked **committed-artifact (CA)** or **historical (H)**.
No dispatcher success is claimed. No Critical or High finding was found in corn scope.

| ID | Severity | One-line finding | Evidence |
|---|---|---|---|
| F-CORN-01 | Medium | `nitrogenFruitSetFactor` explicitly excludes corn, so the asserted tasselling N→quality coupling does not exist. | S |
| F-CORN-04 | Medium | `get_crop_guide` publishes a generic zone bulletin but not corn's catalog window/stages forecast as structured data. | S |
| F-CORN-02 | Low | `foragePriceFactor` has zero callers; early-cut corn forage premium never reaches settlement. | S |
| F-CORN-03 | Low | `crustingStandFactor` has zero callers; a live replacement exists, so this is helper drift, not a loss gap. | S |
| F-CORN-05 | Low | Committed profitability prose disagrees with itself across two current implementation-map docs. | CA |

Counts: Critical 0, High 0, Medium 2, Low 3.

---

## F-CORN-01 — Medium — Corn is excluded from the N fruit-set/quality coupling

**Finding.** `src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor` (line 79)
returns `1` for every crop except `pumpkin` and `dry_bean`:

```ts
if (cropId !== 'pumpkin' && cropId !== 'dry_bean') return 1;   // line 93
```

The function's only live caller is `src/farmbench/engine/crop-nutrients.ts:279`, inside
the crop nutrient settlement path. The corn entity prompt (§3 stage 3) requires that
`nitrogenFruitSetFactor` affect the crop at tasselling, and `lat.md/crop-operations.md`
describes it generally as linking nitrogen to quality. For `corn`/`corn_early` the
factor is always neutral: over- or under-feeding N at tassel cannot change fruit set
through this path. Corn still receives a broad N→yield signal via
`src/farmbench/engine/yield.ts#nitrogenStressFactor` (line 97) folded into the
`nutrientQuality` channel at `src/farmbench/engine/agronomy.ts:1301-1303`, so this is a
partial mechanic / spec mismatch, not a dead N loop.

**Exact fix.** In `src/farmbench/engine/crop-nutrients.ts#nitrogenFruitSetFactor`, add a
corn branch gated on the tasselling/VT stage (reuse the stage key from
`src/farmbench/engine/yield.ts#waterStressStageFor`), returning a bounded 0–1 factor from
the ratio of soil N supply to total N demand; keep the pumpkin/dry-bean branch unchanged.
Consume it in `src/farmbench/engine/agronomy.ts#createAgronomySystem` next to the existing
`nutrientQuality` multiplication (`agronomy.ts:1301-1303`) so the persisted value reaches
stand quality and, through `harvestToInventory`, the lot grade.

- Positive regression: on the same seed/field, a corn stand at VT with soil N below the
  148 lb/ac MRTN band earns a lower persisted quality index and a lower settled lot
  price than a stand fed inside the band.
- Negative regression: corn at VT with adequate N returns `1.0`; pumpkin and dry-bean
  outcomes are bit-identical to before; a non-corn/non-fruit crop still returns `1.0`.

---

## F-CORN-04 — Medium — `get_crop_guide` omits corn's catalog window as structured data

**Finding.** `src/farmbench/tools/registry/observability.ts#getCropGuide` (tool entry at
line 774, registration at 777) defaults the crop to `'corn'` (line 785), reads only
`ZONE_GDD_TARGETS[crop]` (line 787) and returns a generic zone bulletin (lines 824-876).
It does **not** expose the crop catalog's planting/harvest window, stages-with-GDD
targets, or a forecast for corn. Those windows are authoritative in
`src/farmbench/catalog/data/crops/corn.json:11-58`; `get_field_status` does publish a
drydown/flowering forecast (`observability.ts:303,349-357`) but not the catalog window.
There is no `get_crop_catalog` public tool in `src/farmbench/tools/**`. An agent asking
`get_crop_guide({crop:'corn'})` therefore cannot read Apr 15 – Jun 5 / Sep 20 – Nov 10
from that tool, weakening stage-1 discovery. The window is still reachable indirectly
through work-order planning notices (`src/farmbench/tools/work-order-planning.ts:221-222`),
so this is material agent friction rather than a dead loop.

**Exact fix.** In `src/farmbench/tools/registry/observability.ts#getCropGuide`, import
`findCropDefinition`, read the loaded `CropCatalog` from `context.catalog`, and add a
structured `window` field (planting start/end, optimal start/end, harvest start/end,
`to_maturity_c_days`) plus the stage list with per-stage GDD targets to the returned
`data`. Return `window: null` for unknown crops rather than throwing.

- Positive regression: `get_crop_guide({crop:'corn'})` returns the exact catalog window
  and maturity GDD from `corn.json`, matching `get_field_status` forecast dates.
- Negative regression: an unknown crop id returns `OK` with `window: null` and the
  existing bulletin, with no harness error and no state mutation.

---

## F-CORN-02 — Low — `foragePriceFactor` is unwired

**Finding.** `src/farmbench/engine/harvest.ts#foragePriceFactor` (line 385) has **zero
callers** anywhere in `src/farmbench/**`. The corn entity prompt names it in §3 stage 8
as part of the early-cut/root/forage path. Because nothing consumes it, an early-cut
corn forage harvest cannot earn the advertised premium/dock; no state is corrupted and
no cash is minted, but the advertised capability is dead.

**Exact fix.** Consume `foragePriceFactor` in
`src/farmbench/engine/harvest.ts#harvestToInventory` (line 418) when the harvest effect
carries a forage use flag, multiplying the lot's `valueCentsPerUnit`; persist the applied
factor on the lot so `settledLotPriceCents` (`market-sale-paths.ts:108`) prices it.

- Positive regression: an early-cut forage lot settles at the published premium when
  cut before the stated maturity threshold.
- Negative regression: a mature grain lot's value is unchanged, and a late/rained-on
  cut takes the documented haircut.

---

## F-CORN-03 — Low — `crustingStandFactor` is a dead helper with a live replacement

**Finding.** `src/farmbench/engine/timing-curves.ts#crustingStandFactor` (line 194) has
**zero callers**. The live heavy-rain crusting path is
`src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction` (line 363), called
from `src/farmbench/engine/crop-zones.ts:1287` and published by `get_field_status` via
`src/farmbench/tools/registry/observability.ts:1325`. This is helper/doc drift against
the spec's naming, not an unpriced crusting loss.

**Exact fix.** Either delete `crustingStandFactor` and update the stage-4 prose to name
`crustingEmergenceLossFraction`, or add a thin deprecated wrapper that delegates to the
live function so callers and `@lat` links have one target. Do not change the live curve.

- Positive regression: a heavy-rain crusting scenario still applies the same emergence
  loss and publishes `crustLossPct`/`replantRecommended` on the field.
- Negative regression: removing the dead symbol does not change any golden hash or
  any caller's behavior (no caller exists).

---

## F-CORN-05 — Low — Committed profitability prose disagrees across implementation-map docs

**Finding (CA).** `README.md:3` reports the seed-3 scripted reference profit as
**+431,722 cents** (seeds 1–3: −2,103,118 / −2,968,792 / +431,722), while
`lat.md/agent-readiness.md:83` reports seed 3 at **+1,315,119 cents** and different
seed-1/2 losses (−2,095,172 / −3,531,137). Both are current implementation-map documents.
`RELEASE_COMMANDS`/`check-reference-year` verify published flags against recomputed
profit, so one of the quoted figures is stale. Source-only cannot say which, and no
runtime run was authorized; therefore economic viability is reported as **not verifiable**
rather than adopting either number.

**Exact fix.** Regenerate the reference through the sanctioned script
(`bun run reference:year`, per `README.md:5`) and align the prose in `README.md:3` and
`lat.md/agent-readiness.md:83` to the regenerated artifact; do not hand-edit a number.

- Positive regression: the published seed-3 profit in both docs equals the value in
  `docs/reference/scripted-year-baseline.json` and `reference:check` passes.
- Negative regression: changing an unrelated value leaves recomputed profit and flags
  unchanged, proving the figure is derived, not hard-coded prose.

---

## Non-findings (verified live; recorded to prevent false positives)

These were checked for live callers and are **not** findings: `settledLotPriceCents`,
`GRADE_DISCOUNTS`, `identityPreservedSettlementCents`, `specialtyIdentityGates`,
`seedSkuGateMet`, `isolationDistanceMet`, `refugeComplianceMet`, `postStewardshipFine`,
`combineLossFromSettings`, `combineRotorLossPct`, `crackedGrainDockPct`,
`headerCoversCrop`, `headerMismatchOutcome`, `rockIngestionOutcome`,
`moistureCoupledHarvestLossPct`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`,
`crustingEmergenceLossFraction`, `replantTriggered`, `floweringHeatYieldFactor`,
`advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `grainNightShrinkLoss`,
`binMixingSpoilageShare`, `siloHeatingRisk`, `advanceWetHoldingClocks`,
`mycotoxinRiskIndex`, `binEntryAllowed`, `assertTillageSystem`,
`continuousCornYieldFactor`, `CONTRACT_FALLBACK_FACTOR`, `phQualityFactor`,
`waterStressCropIdFor`, `WATER_STRESS_KY`, `predictedFloweringDayFor`.
