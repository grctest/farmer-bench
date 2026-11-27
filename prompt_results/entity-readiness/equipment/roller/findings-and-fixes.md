# Findings and fixes — Roller

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below are **source-verified** against current `src/`. No dispatcher probe, `bun test`, check chain or live provider was run; no runtime success is claimed. Published reference figures (if any) are **committed-artifact**, not proof of current behaviour.

Counts: **Critical 0 / High 0 / Medium 3 / Low 2** (5 total).

---

## ROLLER-R-01 — Medium: Buying a second roller is allowed; no per-equipment duplicate guard

`buy_machine` only refuses duplicates for `milking_parlor` (`src/farmbench/tools/registry/machinery.ts:988-999`); every other catalog id mints a new state-issued `machineId`, so two `roller` purchases both succeed and both carry equity (`src/farmbench/tools/registry/machinery.ts:938-982,1302-1314`). The prompt's 'refuses a second purchase that would double-count the asset' expectation is not met.

**Fix:** Add a general `DUPLICATE_EQUIPMENT` check for single-unit machine ids (or a published fleet cap per id) in `src/farmbench/tools/registry/machinery.ts:983-999`, with `enablingTool: sell_machine` and the existing machine id in the data.

- **Positive regression:** A second buy of the same roller is refused with `DUPLICATE_EQUIPMENT` and no cash movement; buying a different implement still succeeds.
- **Negative regression:** A fleet that legitimately owns two tractors of the same model is not blocked by a blanket id check.


## ROLLER-S1 — Medium: Advertised working width and field capacity are not published to the agent

`get_machinery_status` projects `equipmentCatalog` rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:728-742`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection in `src/farmbench/tools/registry/machinery.ts:728-742` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.


## ROLLER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1192-1222`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) in `src/farmbench/tools/registry/machinery.ts:1197-1222`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.


## ROLLER-R-02 — Low: `crustingStandFactor` is an unwired deprecated helper

The prompt cites `src/farmbench/engine/timing-curves.ts#crustingStandFactor` as part of the rolling loop, but the function is documented as deprecated (`src/farmbench/engine/timing-curves.ts:220-239`) and has no caller outside its definition. The live curve is `crustingEmergenceLossFraction`, called from `src/farmbench/engine/crop-zones.ts:1445` and `src/farmbench/tools/registry/observability.ts:2456`.

**Fix:** Keep the deprecated alias only if a published consumer needs it; otherwise remove it and update `@lat` links to `crustingEmergenceLossFraction`.

- **Positive regression:** Observation and stand settlement both use the one calibrated crusting curve.
- **Negative regression:** Removing the alias does not change any live crusting or roll consequence.


## ROLLER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

The tool description says implements without a tank are exempt from cold soak (`src/farmbench/tools/registry/machinery.ts:697`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:781-783`), and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1196`, `:1889`).

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:697` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

