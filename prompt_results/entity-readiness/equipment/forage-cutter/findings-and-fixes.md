# Findings and fixes — Forage cutter/mower

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Open counts: **Critical 0 / High 0 / Medium 5 / Low 4** (9 total).

## Open findings

### FORAGE-01 — Medium: Full storage blocks bale intake, not the mow/rake order

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`storageCapacityAvailable` (`engine/storage-logistics.ts:371`) is consulted by `baleForage` (`engine/forage.ts:717-737`), after the cut. The `mow_forage`/`rake_forage` work-order path (`tools/registry-work-order-forage.ts`) has no storage preflight, so an agent with no capacity can cut a windrow it cannot bale. Re-verified source-verified.

**Fix:** Add a `storageCapacityAvailable` preflight to `src/farmbench/tools/registry-work-order-forage.ts` that refuses with `STORAGE_FULL` + an enabling tool when no lot can be accepted.

- **Positive regression:** A full barn refuses the mow order before attach/fuel; a freed bin allows it.
- **Negative regression:** A refused order leaves the standing crop and any existing windrow untouched.

### FORAGE-02 — Low: Mower calibration consequence applies to `mow_forage` but not `rake_forage`

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`applyCalibrationConsequences` checks `order.operation === 'mow_forage'` before reducing windrow quality (`engine/machinery-system.ts:1118-1145`); `rake_forage` is not calibrated. `CALIBRATION_KINDS` includes `mower` (`engine/calibration.ts:45-58`), so no bogus planter/sprayer/combine interval is invented. Re-verified source-verified.

**Fix:** Extend the calibration branch to `rake_forage`, or document that the windrow-width setting affects the cut only.

- **Positive regression:** An overdue mower cut lowers windrow quality; a calibrated cut does not.
- **Negative regression:** Raking an existing windrow never changes its rain-hit count or early-cut timestamp.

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

- **COMMON-03** (source-verified) — Alias documented at `src/farmbench/tools/registry/machinery.ts:90-97`; single registration.
- **COMMON-09** (source-verified) — Post-invoke invariants at `src/farmbench/runner/dispatcher.ts:1579`.
- **Lead-window refusal** (source-verified) — 7-day arrival gate at `src/farmbench/tools/registry/machinery.ts:930-945`.
- **Crop-scope gate at activation** (source-verified) — `CROP_SCOPE_MISMATCH` for mow/harvest/rake/terminate_cover (`src/farmbench/engine/scheduler/machine-capability.ts:415-419`) and plant (`:605-609`) from the verdict shared by activation and scheduler.

## Withdrawn / downgraded historical claims

- COMMON-09 ('invariants only at effect/tick boundaries') is withdrawn: `dispatcher.ts:1579` validates post-invoke state.
- 'Purchase ordered too late is silently accepted' is withdrawn where a lead gate exists (`machinery.ts:930-945`).
- 'Out-of-scope crop is merely warned' is withdrawn: `CROP_SCOPE_MISMATCH` is a hard activation refusal.
- Stale audit line numbers were re-derived from current files; every symbol above was located again at re-audit time.
