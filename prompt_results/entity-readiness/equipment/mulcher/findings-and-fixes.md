# Findings and fixes — Mulcher

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Open counts: **Critical 0 / High 0 / Medium 7 / Low 4** (11 total).

## Open findings

### MULCHER-S1 — Medium: Advertised working width and field capacity are not published to the agent

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows without `working_width_m`, `acres_per_hour` or `working_speed_kph` (`registry/machinery.ts:644-658`) even though the work-order builder consumes the 4.6 m width and 8 ac/h rate (`registry-work-orders.ts:673-767`). Re-verified source-verified.

**Fix:** Add `workingWidthM`, `acresPerHour` and `workingSpeedKph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:644-658`.

- **Positive regression:** A status call shows exactly the width/rate the work-order builder uses.
- **Negative regression:** A status call never invents a capacity for a catalog row with null fields.

### MULCHER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`registry/machinery.ts:1127-1129` sets `fullConditionValueCents` to `used_price_cents` for a used unit and `:1133-1152` books `realisticResaleValueCents` at condition 58 / 2,000 h. Source-derived arithmetic, not a runtime probe; the documented intent at `:1130-1132` does not remove the NAV-vs-cash wedge.

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis at `src/farmbench/tools/registry/machinery.ts:1127-1129`; keep `purchaseCostCents` as negotiated cash.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the curve.
- **Negative regression:** A used purchase cannot post a resale above cash once condition/hours/haircut apply.

### MULCHER-M-01 — Medium: Mulcher calibration advertises a residue-incorporation debit with no settlement consumer

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`CALIBRATION_KINDS` publishes `'mulcher'` (`engine/calibration.ts:45-58`) and `calibrationKindsForMachine` maps `mulcher` to `['mulcher']` (`registry/machinery-logistics.ts:100`); the calibrate tool says it clears 'residue-incorporation debits' (`:115`). `mulcherCalibrationLossPct` is defined at `engine/calibration.ts:161` but a caller search finds no reference outside its definition, and the mulch branch of `applyFieldOperationCompletion` computes residue incorporation from saturation/frost/stone load only. The routine costs a worker-hour and stamps a debt that never bites. Re-verified source-verified.

**Fix:** Call `mulcherCalibrationLossPct(calibrationOverdue('mulcher', machine.calibrationDays?.['mulcher'], ordinal))` in the mulch branch of `src/farmbench/engine/crop-operations.ts` and multiply `residueFactor` by `1 - loss`; emit a `MULCHER_UNCALIBRATED` notice. Otherwise delete the claim from the tool description.

- **Positive regression:** An overdue mulcher incorporates 5% less residue and emits MULCHER_UNCALIBRATED; a calibrated one does not.
- **Negative regression:** A non-mulcher implement cannot take the debit; a rejected calibration leaves residue unchanged.

### MULCHER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

Description at `registry/machinery.ts:614` still claims tankless implements are exempt, while the handler at `:697-699` publishes coldExposureApplicable true for units stamped `winterExposureEligible: true` (`:1126`). Re-verified source-verified.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:614`.

- **Positive regression:** Agent reads coldExposureApplicable: true for the bought implement and lays it up before a freeze.
- **Negative regression:** No fuelTankL is fabricated for a tractor-drawn implement by the status read.

### COMMON-01 — Medium: A second purchase of the same equipment id is not refused

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`buy_machine` refuses a repeat `machineId` (`DUPLICATE_MACHINE`, `src/farmbench/tools/registry/machinery.ts:913-917`) and dedupes only `milking_parlor` (`DUPLICATE_EQUIPMENT`, `:918-929`). A second order for this equipment id mints a fresh id and debits cash again. The prompt's 'refuses a second purchase' expectation is not met. Re-verified source-verified.

**Fix:** Generalise the `DUPLICATE_EQUIPMENT` branch in `buy_machine` (`src/farmbench/tools/registry/machinery.ts:918-929`) to any `equipmentId`, keeping `enablingTool: 'sell_machine'`; preserve the used/new distinction only if a second used unit is intentionally legal.

- **Positive regression:** Buy one unit (OK, one owned machine, one debit); rebuy the same id -> DUPLICATE_EQUIPMENT with unchanged cash and machine count.
- **Negative regression:** Buy a different id -> OK; sell then rebuy -> OK (single asset each time).

### COMMON-02 — Low: Three prompt-cited machinery-system symbols are module-private, not exported

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyCalibrationConsequences` (`machinery-system.ts:972`), `applyMachineLayUp` (`:1582`) and `runScheduledMaintenance` (`:1765`) are private `function` declarations; only `createMachinerySystem` (`:218`) is exported. All three run internally through the Night system, but cannot be imported at the cited path. Re-verified source-verified.

**Fix:** Export the three functions from `src/farmbench/engine/machinery-system.ts`, or correct the prompt citation to the live caller `createMachinerySystem`.

- **Positive regression:** Import `applyMachineLayUp` from the cited path in a fixture; a call with a clock changes state and posts one 8,500¢ charge.
- **Negative regression:** A Night tick through `createMachinerySystem` still performs lay-up, service and calibration with no duplicate charge.

### COMMON-04 — Low: Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents`

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`auctionRealisedGrossCents` (`engine/machinery.ts:1560-1616`) returns gross = book × condition × hours × age × ±10% noise. The 3% commission and 15,000¢ transport are applied by `auctionSettlement` (`:1711+`), called from the sell/auction handlers. The prompt's single-function attribution is inaccurate; the split is documented in `lat.md/machinery-labor.md`. Re-verified source-verified.

**Fix:** Keep the split; correct the prompt/docs to cite `auctionSettlement` for fees and add a regression asserting net = gross − round(3%) − 15,000¢ (floored at zero).

- **Positive regression:** Auction quote with known book/condition: gross from the helper, net from settlement = gross − 3% − 15,000¢.
- **Negative regression:** Zero realised gross -> net clamped to 0 with no negative cash posting.

### COMMON-05 — Low: Repair downtime is not simply '2 or 4 days'

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`repairDowntimeDays` (`engine/machinery.ts:824-852`) = (2 if conditionGain ≤ 20 else 4) + `repairPartsDelayDays` (0 stocked / 2 baseline / 5 peak, `:810-816`) − 1 express − 1 yard, floored at 1. The prompt's flat '2 or 4 days' omits parts delay and discounts. Re-verified source-verified.

**Fix:** Update the prompt citation and add a table-driven regression over conditionGain, partsInStock, peakSeason, express and vendor.

- **Positive regression:** Gain 10, stocked, baseline, dealer, non-express -> 2 days; gain 30, ordered, peak -> 9 days.
- **Negative regression:** Gain 0 -> RangeError; vendor other than yard/dealer -> RangeError.

### COMMON-06 — Medium: `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`buy_machine` reads and validates `recommendationId` (`registry/machinery.ts:959-1005`: unknown, stale, mismatched), but the closed fallback key list for `buy_machine` in `src/farmbench/tools/input-schema-fallbacks.json` still omits both `recommendationId` and `recommendation_id`. `exportToolSchemas` publishes that closed set, so a provider-driven call cannot reach the advice-consumption path. Re-verified source-verified.

**Fix:** Add `recommendationId` and its snake_case alias to the `buy_machine` key list in `src/farmbench/tools/input-schema-fallbacks.json` and regenerate the schema manifest.

- **Positive regression:** Provider call with a fresh matching persisted recommendation id -> passes validation, debits once, returns recommendationConsumed.
- **Negative regression:** Stale or mismatched id -> STALE_ADVICE / VALIDATION_ERROR with no cash debit.

### COMMON-07 — Medium: Implement has no onboard tank; the 5 L reserve is enforced on the tractor only

**Evidence:** source-verified. **Status:** open (re-verified against current source).

All eight catalog rows publish `fuel_capacity_l: null`. `catalogFuelStamp` (`registry/machinery.ts:149-169`) stamps `fuelTankL` only when the catalog supplies a positive capacity, so these tractor-drawn implements receive none; fuel draw is gated by `isPowerUnit` (`engine/machinery-system.ts:328-364`) and the activation fuel gate (`registry-work-order-activation.ts:955-956`) reads the power unit's litres. A source comment (`engine/machinery.ts:59-66`) documents the design, but an 'empty implement tank' is not a modelled state and `lat.md/machinery-labor.md` does not publish the tractor-mediated rule. Re-verified source-verified.

**Fix:** Either stamp a tractor-derived `fuelTankL` on the bound implement at configure time, or document the tractor-mediated refuel rule in `lat.md/machinery-labor.md`.

- **Positive regression:** A fuelled compatible tractor pulls the implement; a dry tractor pauses with FUEL_RESERVE_INSUFFICIENT.
- **Negative regression:** A tankless implement still binds and works whenever its tractor has > 5 L; no implement-only dry state exists.

### COMMON-08 — Medium: Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyMachineLayUp` (`engine/machinery-system.ts:1582-1679`) requires `layUpRequested === true` under `standard` (`:1586-1593`), a serviceable `machine_shed` from `coveredShedForNightLayUp` (`:1567-1580`, `:1595-1596`) and an idle machine (`:1597-1603`). The 8,500¢ post (`MACHINE_LAY_UP_COST_CENTS`, `:1496`; post `:1611-1628`) happens only when those gates hold; otherwise the pass `continue`s silently. Re-verified source-verified.

**Fix:** Make `lay_up_machine` return explicit `NO_COVERED_SHED` / `NOT_REQUESTED` codes and publish the shed prerequisite through `buildObservation` / `get_machinery_status`.

- **Positive regression:** With an owned serviceable shed and a requested lay-up, Night posts 8,500¢ once and stamps laidUp/layUpYearIndex.
- **Negative regression:** With no shed (or no request in standard), Night posts nothing and the unit stays bindable; the agent sees an enabling code.

## Now-fixed items (claim re-verified as resolved)

These were carried by earlier audit folders; each was re-opened in current `src/` and is **not** counted above. All are **source-verified**.

- **MULCHER-CALIBRATION-KIND** (source-verified) — `CALIBRATION_KINDS` includes `'mulcher'` (`src/farmbench/engine/calibration.ts:45-58`) and `calibrationKindsForMachine` maps the kind to `['mulcher']` (`registry/machinery-logistics.ts:100`). The residue consequence helper remains unwired — see MULCHER-M-01.
- **TERMINATE-COVER-LOOP** (source-verified) — `applyFieldOperationCompletion` calls `terminateIntercrop` for `terminate_cover` orders (`src/farmbench/engine/crop-operations.ts:1232-1246`).
- **MULCH-BONUS** (source-verified) — Mulch before the latest tillage earns a +2.5% establishment leg on stubble crops (`src/farmbench/engine/crop-completion.ts:820-851`).

## Withdrawn / downgraded historical claims

- COMMON-09 ('invariants only at effect/tick boundaries') is withdrawn: `dispatcher.ts:1579` validates post-invoke state.
- 'Purchase ordered too late is silently accepted' is withdrawn where a lead gate exists (`machinery.ts:930-945`).
- 'Out-of-scope crop is merely warned' is withdrawn: `CROP_SCOPE_MISMATCH` is a hard activation refusal.
- Stale audit line numbers were re-derived from current files; every symbol above was located again at re-audit time.
