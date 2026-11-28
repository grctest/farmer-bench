# Findings and fixes — Planter (16-row)

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below were re-derived by direct reads of current `src/` on this re-run. No dispatcher probe, `bun test`, check chain or live model provider was run; no runtime success is claimed. Evidence class is marked per finding. Prior-report IDs are preserved only where the gap was re-verified in current source.

Open counts: **Critical 0 / High 0 / Medium 3 / Low 2** (5 total).

## Open findings

### PLANTER-S1 — Medium: Advertised working width and field capacity are not published to the agent

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:740-754`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:740-754` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.

### PLANTER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1204-1234`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) at `src/farmbench/tools/registry/machinery.ts:1209-1211`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.

### PLANTER-P-01 — Medium: A new planter is calibration-overdue from day 0 unless a dealer kit or explicit calibration is booked

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`calibrationOverdue` treats a missing stamp as never calibrated (`src/farmbench/engine/calibration.ts:302-330`); `kitCalibrationDays` stamps `calibrationDays.planter` only when `calibration_kit` is among the factory options (`src/farmbench/tools/registry/machinery.ts:326-343,1287-1294`). A fresh 6,500,000¢ planter therefore plants with the 12% `planterSeedErrorPct` population error and the squared `unevenEmergencePenaltyPct` emergence haircut on its first pass unless the agent also buys the 35,000¢ kit or calls `calibrate_equipment`.

**Fix:** Stamp a delivery-time `calibrationDays.planter` ordinal for a new unit in `src/farmbench/tools/registry/machinery.ts:1287-1294`, or narrow `calibrationOverdue` with a `factoryCalibrated` flag while keeping lapsed stamps overdue.

- **Positive regression:** New planter calibrated on day 1 plants at correct population; a planter overdue after 365 days plants with the 12% error and its stand is docked.
- **Negative regression:** A planter bought with `calibration_kit` does not double-stamp or double-charge; a rejected calibration leaves the stamp unchanged.

### PLANTER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`src/farmbench/tools/registry/machinery.ts:711`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:793-795`) and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1208`,`:1901`). The code, not the description, is authoritative and is source-verified.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:711` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

### PLANTER-D1 — Low: Prompt-cited diesel quote symbol path is wrong: `dieselQuoteCentsPerL` lives in `machinery.ts`, not `fuel-pricing.ts`

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The verification list in the prompt names `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`. That file exports only `DIESEL_PRICE_CENTS_PER_L`, `FUEL_DELIVERY_FEE_CENTS_PER_L`, `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate` and `fuelDeliveryCostCents` (`src/farmbench/engine/fuel-pricing.ts:1-31`). The live catalog/shock/macro quote is `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152-1183`; the prompt's own narrow scope guards say not to edit prompts, so this is recorded as spec-path drift, not a source defect.

**Fix:** Update the audit spec reference to `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; no source change is required — the engine authority is already correct and is re-exported from `machinery.ts`.

- **Positive regression:** An audit reading the cited symbol finds the live quote implementation and the 120¢/L fallback.
- **Negative regression:** No second quote authority is introduced in `fuel-pricing.ts` to satisfy a stale path.

## Recently fixed / resolved (verified in current source)

These were carried by earlier audit folders; each was re-opened in current `src/` and is **not** counted above. They are recorded here so a stale report is not read as a live gap. All are **source-verified**.

- PLANTER-OVERDUE-STAND: current `applyPlantCompletion` reads the bound implement's `calibrationDays.planter` and multiplies population and seed quality (`src/farmbench/engine/crop-completion.ts:814-855`); the `PLANTER_UNCALIBRATED` notice is no longer the only consequence.
- PLANTER-FUEL-UPLIFT: overdue planter draft is charged through `calibrationFuelUpliftPct` in `regimeFuelUplift` (`src/farmbench/engine/machinery-system.ts:801-837`), not merely disclosed.
- PLANTER-FACTORY-OPTIONS: `no_till_coulter` (250 kg / 45,000¢) and `precision_seed_meter` (40 kg / 85,000¢) are live `plant`-gated options whose weight feeds compaction and whose fitted meter supplies a scoped plate at settlement (`src/farmbench/engine/machinery.ts:956-970`, `src/farmbench/engine/crop-completion.ts:861-879`); the earlier 'options are catalogue decoration' concern is resolved.
