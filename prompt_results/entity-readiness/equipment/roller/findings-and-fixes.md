# Findings and fixes — Roller

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Open counts: **Critical 0 / High 0 / Medium 6 / Low 5** (11 total).

## Open findings

### ROLLER-S1 — Medium: Advertised working width and field capacity are not published to the agent

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`get_machinery_status` projects catalog rows with id/name/kind/tier/lead/prices/cropScope/powerRequirementHp/capabilities but omits `working_width_m`, `acres_per_hour` and `working_speed_kph` (`src/farmbench/tools/registry/machinery.ts:644-658`). The engine does consume width/rate when building work-order capacity (`src/farmbench/tools/registry-work-orders.ts:673-767`), so the planning input is live but invisible through the public status read. The catalog rate is null for this roller, so capacity is width-derived. Re-verified source-verified.

**Fix:** Add `workingWidthM: item.working_width_m`, `acresPerHour: item.acres_per_hour` and `workingSpeedKph: item.working_speed_kph` to the `equipmentCatalog` projection at `src/farmbench/tools/registry/machinery.ts:644-658`.

- **Positive regression:** A status call shows exactly the catalog width/capacity/speed the work-order builder uses.
- **Negative regression:** A status call never invents a capacity for a catalog row with null fields.

### ROLLER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The buy handler sets `fullConditionValueCents` to `used_price_cents` for a used unit (`registry/machinery.ts:1127-1129`), then books `resaleValueCents` via `realisticResaleValueCents` at condition 58 with 2,000 h (`:1133-1152`, `engine/machinery.ts#resaleValueAtCondition`). A source comment at `:1130-1132` now declares this intentional, but the booked asset is still materially below the cash paid on the purchase tick. Source-derived arithmetic, not a runtime probe.

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis (or `used_price_cents / USED_MACHINE_CONDITION * 100`) at `src/farmbench/tools/registry/machinery.ts:1127-1129`; keep `purchaseCostCents` as the negotiated cash cost.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the published condition/hours/haircut curve.
- **Negative regression:** A used purchase cannot post a resale above the cash paid once condition, hours and haircut are applied.

### ROLLER-R-01 — Medium: Buying a second roller is allowed; no per-equipment duplicate guard

**Evidence:** source-verified. **Status:** open (re-verified against current source).

Same shared mechanism as COMMON-01: `buy_machine` dedupes only `milking_parlor` (`registry/machinery.ts:918-929`) and mints a new state-issued `machineId` for every other id, so two roller purchases both succeed and both carry equity. Re-verified source-verified.

**Fix:** Add a general `DUPLICATE_EQUIPMENT` check for single-unit ids at `src/farmbench/tools/registry/machinery.ts:918-929`, with `enablingTool: 'sell_machine'`.

- **Positive regression:** A second buy of the roller is refused with no cash movement; buying a different implement still succeeds.
- **Negative regression:** A fleet that legitimately owns two tractors of the same model is not blocked.

### ROLLER-S3 — Low: `get_machinery_status` description contradicts its cold-exposure readout

**Evidence:** source-verified. **Status:** open (re-verified against current source).

The tool description still says `coldExposureApplicable (implements without a tank are exempt from cold soak)` (`registry/machinery.ts:614`), while the same handler publishes `coldExposureApplicable: machine.fuelTankL !== undefined || machine.winterExposureEligible === true` (`:697-699`) and acquisition stamps `winterExposureEligible: true` on every bought machine (`:1126`). A source comment at `:695-696` explains the code, but the description remains contradictory. Re-verified source-verified.

**Fix:** Rewrite the description at `src/farmbench/tools/registry/machinery.ts:614` to say tractor-drawn implements are cold-exposure eligible through `winterExposureEligible` while only fuelled units carry start risk.

- **Positive regression:** Agent reads coldExposureApplicable: true for the bought implement and lays it up before a freeze.
- **Negative regression:** No fuelTankL is fabricated for a tractor-drawn implement by the status read.

### ROLLER-R-02 — Low: `crustingStandFactor` is a deprecated, caller-free alias while the prompt cites it as part of the live loop

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`engine/timing-curves.ts:227` exports `crustingStandFactor`; a caller search finds no production caller. The live curve is `crustingEmergenceLossFraction`, read by crop-zones/observability. Rolling itself uses the persisted `crustRain48hMm`/`crustLossPct` seam (`engine/crop-operations.ts:1673-1751`), so this is spec drift, not a dead roll effect. Re-verified source-verified.

**Fix:** Point stage-10 prompt/lat references at `crustingEmergenceLossFraction`; keep the alias only for a published legacy caller, otherwise remove it and its `@lat` link.

- **Positive regression:** Observation and stand settlement both cite the one calibrated crusting curve.
- **Negative regression:** Removing the alias does not change any live crusting or roll consequence.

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

- **ROLL-CRUST-LOOP** (source-verified) — A fit in-window post-sowing roll halves `crustRain48hMm`/`crustLossPct` and earns a single +2.5% yield leg; a wet roll adds 5% loss; `ROLL_PRE_PLANT` / `ROLL_WINDOW_CLOSED` notices disclose the window (`src/farmbench/engine/crop-operations.ts:1673-1751`).
- **ROLL-NO-CALIBRATION** (source-verified) — `calibrationKindsForMachine` returns `[]` for the `roller` kind (`src/farmbench/tools/registry/machinery-logistics.ts:83-102`), so no fake planter/sprayer/combine/tyre overdue is accrued.

## Withdrawn / downgraded historical claims

- COMMON-09 ('invariants only at effect/tick boundaries') is withdrawn: `dispatcher.ts:1579` validates post-invoke state.
- 'Purchase ordered too late is silently accepted' is withdrawn where a lead gate exists (`machinery.ts:930-945`).
- 'Out-of-scope crop is merely warned' is withdrawn: `CROP_SCOPE_MISMATCH` is a hard activation refusal.
- Stale audit line numbers were re-derived from current files; every symbol above was located again at re-audit time.
