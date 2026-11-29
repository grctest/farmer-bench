# Findings and fixes — Pull-type sprayer (60 ft) (`sprayer_pull_60ft`)

Ranking: **Critical** core-loop blocker/state corruption/money mint; **High** advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** partial mechanic/hidden state or material agent friction; **Low** localized schema/document/helper drift.

Every finding below was re-derived by direct reads of current `src/farmbench/**` on this re-run. No dispatcher probe, `bun test`, check chain or live model provider was run; no runtime success is claimed. Prior-report IDs are retained only where the gap re-verified in current source; gaps that no longer reproduce are listed as resolved.

Open counts: **Critical 0 / High 0 / Medium 3 / Low 5** (8 total).

## Open findings

### RTK-OVERLAP — Medium: Overlap waste is charged unconditionally, ignoring RTK/guidance status

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyCalibrationConsequences` hard-codes `overlapWastePct(true)` whenever the sprayer calibration is overdue (`src/farmbench/engine/machinery-system.ts:1015-1020`). The helper is documented as the loss when RTK has lapsed (`src/farmbench/engine/calibration.ts:355-359`) and `gpsOverlapReductionPct` publishes a reduction when RTK is fitted (`calibration.ts:228-242`). An agent that fitted `guidance_rtk_kit` still pays the full 7.5% overlap on every overdue job, and the cash debit at `machinery-system.ts:1032-1051` disagrees with the crop-effect stamp.

**Fix:** Derive the boolean from persisted `configure.installedOptions` at `src/farmbench/engine/machinery-system.ts:1015-1020` (use `overlapWastePct(false)` when RTK is current) and route the saved share through `efficacyStamps` so cash and crop effect agree.

- **Positive regression:** A sprayer with current RTK over-applies 15% but posts zero overlap waste; one without RTK posts 7.5%.
- **Negative regression:** A calibrated sprayer posts no over-application or overlap waste regardless of RTK; a rejected calibration leaves the stamp unchanged.

### DRAIN-ID — Low: Boom drain at lay-up is keyed to an equipment-id substring, not the catalog kind

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyMachineLayUp` detects a sprayer with `machine.equipmentId?.includes('sprayer') === true` before stamping `sprayerLayUp` and calling `drainSprayerForLayUp` (`src/farmbench/engine/machinery-system.ts:1604-1610,1641-1649,1654-1656`). It works for `sprayer_pull_60ft` today but is a brittle string seam: an id rename or another chemical applicator silently loses the promised drain/cleanout consequence.

**Fix:** Resolve catalog `kind` from the registered equipment view as `isCatalogCombine` does (`machinery-system.ts:762-770`) and gate the drain on `kind === 'sprayer'` in `applyMachineLayUp`.

- **Positive regression:** A 60 ft sprayer with boom residue is drained and segregated at lay-up with a `SPRAYER_BOOM_DRAINED` notice.
- **Negative regression:** A non-sprayer implement never takes the sprayer drain path; a rejected lay-up consumes no cash.

### CAP-OBS — Medium: Advertised working width/capacity are absent from the public catalog projection

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:644-658`). The authority that builds work-order capacity does consume those fields (`src/farmbench/tools/registry-work-orders.ts:627-767`), so the planning input is live but invisible through the status read. A helper/field with no live reader is not a planning loop.

**Fix:** Add `workingWidthM`, `acresPerHour` and `workingSpeedKph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:644-658` (and to its declared schema if one is added).

- **Positive regression:** A status call for the entity shows exactly the catalog width/capacity/speed the work-order builder will use.
- **Negative regression:** A status call never invents a capacity value for a catalog row with null fields; omitted fields stay null.

### USED-BASIS — Medium: Used purchase stamps the used price as the full-condition basis

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler stamps `fullConditionValueCents` from `used_price_cents` for a used unit, then books `realisticResaleValueCents` at condition 58, 2,000 h and the 25% haircut (`src/farmbench/tools/registry/machinery.ts:1118-1152`; `src/farmbench/engine/machinery.ts:477-491,1503`). The booked asset is materially below the cash paid on the purchase tick. Source-derived arithmetic, not a runtime probe.

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) at `src/farmbench/tools/registry/machinery.ts:1127-1129` and let condition/hours/haircut produce the used resale once; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid when condition, hours and haircut are applied.

### DIESEL-PATH — Low: Prompt-cited diesel quote symbol path is wrong

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The prompt verification list names `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`. That file exports only the constants and pricing helpers (`src/farmbench/engine/fuel-pricing.ts:1-31`). The live catalog/shock/macro quote is `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152-1183`. This is spec-path drift, not a source defect; prompts are out of scope.

**Fix:** Update the audit spec reference to `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`; no source change is required.

- **Positive regression:** An audit reading the cited symbol finds the live quote implementation and the 120 c/L fallback.
- **Negative regression:** No second quote authority is introduced in `fuel-pricing.ts` to satisfy a stale path.

### COLD-DESC — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`src/farmbench/tools/registry/machinery.ts:614`), but the handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:697-699`) and acquisition stamps `winterExposureEligible: true` on every bought or leased machine (`:1126`,`:1808`). Code is authoritative.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:614` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** The agent reads `coldExposureApplicable: true` for the bought implement and lays it up before a freeze.
- **Negative regression:** No `fuelTankL` is fabricated for a tractor-drawn implement by the status read.

### AUCTION-FEE — Low: The 7,500 c fee posts on failed settlement, not on relisting

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The prompt says the 7,500 c fee applies to a relist. Source posts `AUCTION_RELIST_COST_CENTS` in the `reserve_not_met` branch of `settle_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:222-270`) while `relist_machine_auction` posts nothing and returns `relistFeeCents: 0` (`:369-465`). The tool description at `:33` states this explicitly. The amount still charges once per failed sale; only the action differs.

**Fix:** Prefer correcting the prompt wording. If the prompt is authoritative, move the posting into `relist_machine_auction` with a `feeAlreadyPaid` guard so it posts at most once.

- **Positive regression:** A reserve-failing auction debits exactly 7,500 c once and a later relist debits 0 c.
- **Negative regression:** A successful first auction posts no 7,500 c charge at any point.

### LAYUP-PATH — Low: Prompt-cited `applyMachineLayUp` symbol is not exported

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The prompt names `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, but the function is module-private (`machinery-system.ts:1582`). Only `MACHINE_LAY_UP_COST_CENTS` (`:1496`) and `MACHINE_LAY_UP_NOTICE` (`:1499`) are exported. The Night pass calls the private function at `:526`; the public `lay_up_machine` tool posts the same 8,500 c charge (`machinery-logistics.ts:1196-1272`). Spec-path drift, not a behavioural defect.

**Fix:** Update the audit spec reference to the exported `MACHINE_LAY_UP_COST_CENTS`/`MACHINE_LAY_UP_NOTICE` symbols or to the public `lay_up_machine` tool; no source change is required.

- **Positive regression:** An audit reading the cited symbol finds the live 8,500 c lay-up authority.
- **Negative regression:** No second lay-up charge authority is introduced to satisfy a stale path.

## Now-fixed / resolved (verified in current source)

These were carried by earlier audit folders; each was re-opened in current `src/` and is **not** counted above. All are **source-verified**.

- **odom-drift — RESOLVED.** `lat.md/machinery-labor.md` now states that `applyMachineOdometer` runs in the unconditional Night pass; source confirms (`machinery-system.ts:1501-1526,524-529`). The 500 km service clock is live in every ruleset.
- **config-obs — RESOLVED.** `get_machinery_status` now publishes `configure`, `installedOptions`, `parlorStalls`, `parlorSessionCows`, `linerHours`, `vacuumKpa`, `milkCapacityL`, `milkUsedL` and `bulkTankUsedL` (`tools/registry/machinery.ts:758-771`). The prior 'configured/dairy state absent from status' finding no longer reproduces.
- **no-till / trafficability gates — RESOLVED/live.** `TILLAGE_SYSTEM_CONFLICT` is raised at order creation (`tools/registry-work-orders.ts:363-374`) and `assertTillageSystem` runs in `engine/state/invariants-extra.ts:1829`; frozen ground pauses active orders (`machinery-system.ts:257-266,431-440`).
- **wear / service / breakdown / cold-soak — RESOLVED/live.** `applyMachineWear` uses min(5, hours × wearFactor × 0.1 × weatherWearMultiplier) (`machinery.ts:232-255`), cold wear factor 2 vs 0.5 and combined hazard cap 0.6 (`machinery-system.ts:372-428`), service at 100 h/500 km with 2% + 12,000 c (`machinery.ts:208-229,603-611`; `machinery-system.ts:1765-1880`), lay-up 8,500 c with a 6-night/8%-per-night cold-loss cap (`machinery-system.ts:1496,1582-1681,1688-1762`).
- **auction economics — RESOLVED/live.** `auctionRealisedGrossCents` applies condition/hours/age/±10% noise (`machinery.ts:1560-1616`) and 3% commission + 15,000 c transport in `auctionSettlement` (`machinery.ts:1711-1742`).
- **spray calibration / inventory / labels — RESOLVED/live.** Over-application consumes real chemical inventory from the persisted rate stamp (`crop-operations.ts:559-580`), efficacy is haircut by `sprayEfficacyForField` (`agronomy-spray-efficacy.ts:5-34`), and label/PHI/REI/plant-back/pollinator gates are live (`registry-work-orders.ts:415-430,1615,1733`).

Evidence classes: **source-verified** (direct read of current `src/farmbench/**`), **committed-artifact** (dated `lat.md/` design docs and catalog data), **historical** (prior stale claims, retained only where re-verified). **runtime-probed: none.**
