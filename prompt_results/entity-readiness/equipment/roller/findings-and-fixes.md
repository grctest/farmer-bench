# Findings and fixes — Roller

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below were re-derived by direct reads of current `src/` on this re-run. No dispatcher probe, `bun test`, check chain or live model provider was run; no runtime success is claimed. Evidence class is marked per finding. Prior-report IDs are preserved only where the gap was re-verified in current source.

Open counts: **Critical 0 / High 0 / Medium 3 / Low 2** (5 total).

## Open findings

### ROLLER-S1 — Medium: Advertised working width and field capacity are not published to the agent

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:740-754`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:740-754` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.

### ROLLER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1204-1234`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) at `src/farmbench/tools/registry/machinery.ts:1209-1211`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.

### ROLLER-R-01 — Medium: Buying a second roller is allowed; no per-equipment duplicate guard

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler refuses a duplicate `machineId` and a second `milking_parlor` only (`src/farmbench/tools/registry/machinery.ts:995-1011`); every other catalog id mints a new state-issued `machineId`, so two `roller` purchases both succeed and both carry equity. The prompt's 'refuses a second purchase that would double-count the asset' expectation is not met.

**Fix:** Add a general `DUPLICATE_EQUIPMENT` check for single-unit machine ids (or a published fleet cap per id) at `src/farmbench/tools/registry/machinery.ts:995-1011`, with `enablingTool: 'sell_machine'` and the existing machine id in `data`.

- **Positive regression:** A second buy of the same roller is refused with `DUPLICATE_EQUIPMENT` and no cash movement; buying a different implement still succeeds.
- **Negative regression:** A fleet that legitimately owns two tractors of the same model is not blocked by a blanket id check.

### ROLLER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`src/farmbench/tools/registry/machinery.ts:711`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:793-795`) and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1208`,`:1901`). The code, not the description, is authoritative and is source-verified.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:711` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

### ROLLER-R-02 — Low: `crustingStandFactor` is a deprecated, caller-free alias while the prompt cites it as part of the live loop

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`src/farmbench/engine/timing-curves.ts:218-239` documents `crustingStandFactor` as deprecated and delegating to `crustingEmergenceLossFraction`; a caller search finds no production caller. The live curve is `crustingEmergenceLossFraction` (`src/farmbench/engine/timing-curves.ts:452`), read by `crop-zones.ts` and `observability.ts`. Rolling itself uses the persisted `crustRain48hMm`/`crustLossPct` seam (`src/farmbench/engine/crop-operations.ts:1640-1706`), so this is spec drift, not a dead roll effect.

**Fix:** Point stage-10 prompt/lat references at `crustingEmergenceLossFraction`; keep the alias only for a published legacy caller, otherwise remove it and its `@lat` link.

- **Positive regression:** Observation and stand settlement both cite the one calibrated crusting curve.
- **Negative regression:** Removing the alias does not change any live crusting or roll consequence.

## Recently fixed / resolved (verified in current source)

These were carried by earlier audit folders; each was re-opened in current `src/` and is **not** counted above. They are recorded here so a stale report is not read as a live gap. All are **source-verified**.

- ROLL-CRUST-LOOP — FIXED/live: a fit in-window post-sowing roll halves `crustRain48hMm`/`crustLossPct` and earns a single +2.5% yield leg; a wet roll adds 5% loss, and `ROLL_PRE_PLANT`/`ROLL_WINDOW_CLOSED` notices disclose the window (`src/farmbench/engine/crop-operations.ts:1640-1776`).
- ROLL-NO-CALIBRATION — FIXED/live: `calibrationKindsForMachine` maps `roller` (an unknown kind in the tables) to `[]`, so the roller accrues no fake planter/sprayer/combine/tyre overdue `src/farmbench/tools/registry/machinery-logistics.ts:83-102`.
