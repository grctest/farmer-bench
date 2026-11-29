# Findings and fixes — Stone picker

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead or materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Open counts: **Critical 0 / High 0 / Medium 5 / Low 4** (9 total).

## Open findings

### STONE-01 — Medium: Stone affects harvest dockage and damage, not `potatoBlightQuality` itself

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`potatoBlightQuality(pressure)` (`engine/crop-quality.ts:93`) is a blight-only curve. Stone is priced at settlement by `stoneBruiseDockagePct` × `stoneDockageSensitivityForCrop` (`engine/crop-completion-harvest.ts:616-617`, `engine/soil-grading.ts:228-246`) and by `stoneDamageProbability` (`crop-completion-harvest.ts:226`). The prompt's direct stone→blight link is indirect through persisted field state. Re-verified source-verified.

**Fix:** Document the indirect path in `lat.md/crops.md`, or add a stone term to `potatoBlightQuality` and update every caller and forecast together.

- **Positive regression:** Two fields with identical blight but different stone load settle at different dockage.
- **Negative regression:** A cleared field and a stony field with identical blight produce identical potatoBlightQuality output.

### STONE-02 — Low: Below-ceiling gate now exists, but is skipped when `stoneLoad` is undefined

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`createOperationWorkOrder` refuses `stone_pick` below the crop ceiling with `BELOW_STONE_CEILING` (`registry-work-orders.ts:349-360`), resolving the old 'consequence-free pass' claim for fields that publish a stone load. The guard is conditional on `field.stoneLoad !== undefined`; the completion branch can then trample a young stand on a field with no stone seam. Re-verified source-verified.

**Fix:** Refuse `stone_pick` when `field.stoneLoad === undefined` as well (`src/farmbench/tools/registry-work-orders.ts:351`), with the same enabling tool.

- **Positive regression:** Load 3 with potato ceiling 2 -> allowed; load 2 -> BELOW_STONE_CEILING; undefined load -> refused.
- **Negative regression:** A mature stand on an above-ceiling field loses exactly one stone class and no yield potential.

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

- **COMMON-03** (source-verified) — `configureToolEntries` is documented in-source as a backwards-compatible barrel alias of the single `configureMachineToolEntry` (`src/farmbench/tools/registry/machinery.ts:90-97`); no second registration exists.
- **COMMON-09** (source-verified) — The dispatcher calls `assertStateInvariants(nextState)` on the post-invoke state (`src/farmbench/runner/dispatcher.ts:1579`); the stale 'effect/tick boundaries only' claim is withdrawn.
- **Below-stone-ceiling gate** (source-verified) — Consequence-free pick below the ceiling is refused with `BELOW_STONE_CEILING` (`src/farmbench/tools/registry-work-orders.ts:349-360`); the undefined-load residue case remains STONE-02.

## Withdrawn / downgraded historical claims

- COMMON-09 ('invariants only at effect/tick boundaries') is withdrawn: `dispatcher.ts:1579` validates post-invoke state.
- 'Purchase ordered too late is silently accepted' is withdrawn where a lead gate exists (`machinery.ts:930-945`).
- 'Out-of-scope crop is merely warned' is withdrawn: `CROP_SCOPE_MISMATCH` is a hard activation refusal.
- Stale audit line numbers were re-derived from current files; every symbol above was located again at re-audit time.
