# Findings and fixes — Pull-type sprayer (60 ft)

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below were re-derived by direct reads of current `src/` on this re-run. No dispatcher probe, `bun test`, check chain or live model provider was run; no runtime success is claimed. Evidence class is marked per finding. Prior-report IDs are preserved only where the gap was re-verified in current source.

Open counts: **Critical 0 / High 0 / Medium 4 / Low 1** (5 total).

## Open findings

### PULL-S1 — Medium: Advertised working width and field capacity are not published to the agent

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:740-754`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:740-754` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.

### PULL-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1204-1234`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) at `src/farmbench/tools/registry/machinery.ts:1209-1211`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.

### PULL-S-02 — Medium: Overlap waste is charged unconditionally, ignoring published RTK/guidance status

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyCalibrationConsequences` computes `const overlap = overlapWastePct(true)` whenever the sprayer calibration is overdue (`src/farmbench/engine/machinery-system.ts:1015-1020`). The helper is documented as the loss when RTK guidance has lapsed (`src/farmbench/engine/calibration.ts:356-359`), and `gpsOverlapReductionPct` publishes a 10%/5% reduction when RTK is available (`src/farmbench/engine/calibration.ts:227-242`). An agent that fitted `guidance_rtk_kit` and kept it current is still charged the full 7.5% overlap on every overdue spray job.

**Fix:** Derive the boolean from persisted `configure.installedOptions`/RTK state in `src/farmbench/engine/machinery-system.ts:1015-1020` (use `overlapWastePct(false)` when RTK is current) and route the saved share through the `efficacyStamps` so cash and crop effect agree.

- **Positive regression:** A sprayer with current RTK over-applies 15% but posts zero overlap waste; one without RTK posts 7.5%.
- **Negative regression:** A calibrated sprayer posts no over-application or overlap waste regardless of RTK; a rejected calibration leaves the stamp unchanged.

### PULL-S-03 — Medium: Boom residue drain at lay-up is keyed to an equipment-id substring, not the catalog kind

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyMachineLayUp` detects a sprayer by `machine.equipmentId?.includes('sprayer') === true` and only then stamps `sprayerLayUp` and calls `drainSprayerForLayUp` (`src/farmbench/engine/machinery-system.ts:1604-1610,1641-1649,1654-1656`). This works for `sprayer_pull_60ft` today (source-verified) but is a brittle string seam: an id rename or another chemical applicator silently loses the drain/cleanout consequence while the tool description promises it.

**Fix:** Resolve the catalog `kind` from the registered equipment view (as `isCatalogCombine` does at `src/farmbench/engine/machinery-system.ts:762-770`) and gate the drain on `kind === 'sprayer'` in `applyMachineLayUp`.

- **Positive regression:** A 60 ft sprayer with boom residue is drained and segregated at winter lay-up with a `SPRAYER_BOOM_DRAINED` notice.
- **Negative regression:** A non-sprayer implement never takes the sprayer drain path; a rejected lay-up consumes no cash.

### PULL-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`src/farmbench/tools/registry/machinery.ts:711`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:793-795`) and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1208`,`:1901`). The code, not the description, is authoritative and is source-verified.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:711` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

## Recently fixed / resolved (verified in current source)

These were carried by earlier audit folders; each was re-opened in current `src/` and is **not** counted above. They are recorded here so a stale report is not read as a live gap. All are **source-verified**.

- PULL-S-01 (over-applied chemical billed to cash but not debited from inventory) — FIXED: `applySprayWorkOrderCore` now consumes `appliedRateLPerAcre * order.acres`, derived from the persisted `effectData.overapplyPct`/`overlapPct` stamps (`src/farmbench/engine/crop-operations.ts:552-580`). The chemical inventory and the crop-damage basis agree; no new stock is minted.
- SPRAY-CALIBRATION-EFFICACY — FIXED: `sprayEfficacyForField` reads `overapplyPct`/`overlapPct` off the last completed spray order and haircuts efficacy by up to 50% (`src/farmbench/engine/agronomy-spray-efficacy.ts:5-34`); the `SPRAYER_UNCALIBRATED` notice is not the only result.
- SPRAY-INVENTORY-GATE — FIXED: label/PHI/REI/plant-back and pollinator gates are live in `src/farmbench/tools/registry-work-orders.ts:415-430,772-799,1733` and the spraying tool in `src/farmbench/tools/registry/field-work.ts`.
