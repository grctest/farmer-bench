# Findings and fixes — Pull-type sprayer (60 ft)

Ranking: **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic, hidden state or material agent friction; **Low** localized schema/document/helper drift.

All findings below are **source-verified** against current `src/`. No dispatcher probe, `bun test`, check chain or live provider was run; no runtime success is claimed. Published reference figures (if any) are **committed-artifact**, not proof of current behaviour.

Counts: **Critical 0 / High 1 / Medium 3 / Low 1** (5 total).

---

## PULL-S-01 — High: Over-applied chemical is billed to cash but not debited from inventory

`applyCalibrationConsequences` posts the extra-application waste as a `crop_protection`/`cash` ledger pair and stamps the order with 15% over-apply plus 7.5% overlap (`src/farmbench/engine/machinery-system.ts:970-1011,1128-1142`). `applySprayWorkOrderCore` computes `appliedRateLPerAcre` for label/carryover/resistance but consumes inventory with `round(effectData.rateLPerAcre * order.acres)` (`src/farmbench/engine/crop-operations.ts:557-575`). The agent therefore pays for chemistry that the inventory ledger still reports as on hand.

**Fix:** Consume `appliedRateLPerAcre * order.acres` in `src/farmbench/engine/crop-operations.ts:572-575`, sourced from the persisted `effectData.overapplyPct`/`overlapPct` stamps written by `applyCalibrationConsequences`, and remove the duplicate cash-only waste post or keep it as a disposal fee with a clear memo.

- **Positive regression:** An overdue spray job debits inventory by the applied litres and posts one waste entry; the remaining stock matches the new total.
- **Negative regression:** A freshly calibrated spray job consumes exactly the booked rate and posts no over-application entry.


## PULL-S-02 — Medium: Overlap waste is charged unconditionally, ignoring published RTK status

`applyCalibrationConsequences` calls `overlapWastePct(true)` whenever the sprayer calibration is overdue, while the helper is documented as the loss when RTK guidance has lapsed (`src/farmbench/engine/machinery-system.ts:976`, `src/farmbench/engine/calibration.ts:356-359`). An agent with live RTK is still charged the 7.5% overlap figure.

**Fix:** Derive the boolean from persisted `configure.guidanceRtkKit`/RTK state (or `overlapWastePct(false)` when RTK is current) in `src/farmbench/engine/machinery-system.ts:970-985`.

- **Positive regression:** A sprayer with current RTK over-applies by 15% but has zero overlap waste; one without RTK has 7.5%.
- **Negative regression:** A calibrated sprayer never posts overlap waste regardless of RTK state.


## PULL-S1 — Medium: Advertised working width and field capacity are not published to the agent

`get_machinery_status` projects `equipmentCatalog` rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:728-742`). The engine does consume those catalog fields when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection in `src/farmbench/tools/registry/machinery.ts:728-742` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.


## PULL-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit and then calls `realisticResaleValueCents` at condition 58 with 2,000 h and the 25% used-sale haircut (`src/farmbench/tools/registry/machinery.ts:1192-1222`, `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is therefore materially below the cash paid on the purchase tick. **Source-derived arithmetic, not a runtime probe.**

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) in `src/farmbench/tools/registry/machinery.ts:1197-1222`, and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.


## PULL-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

The tool description says implements without a tank are exempt from cold soak (`src/farmbench/tools/registry/machinery.ts:697`), but the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:781-783`), and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1196`, `:1889`).

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:697` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

