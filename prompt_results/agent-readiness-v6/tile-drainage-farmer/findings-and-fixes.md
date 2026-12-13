# Findings and fixes - tile-drainage farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 0, Medium 1, Low 8**.

Prior-review note: the prompt lists TD-01 (caller design validated), TD-03 (Night caller of `drainageNightEffects`) and L-63-1 as resolved and M-63-1 as still open. Re-checked at current source: the Night caller exists (`src/farmbench/engine/automation.ts:300-360`) and direct `repair_tile` completes a pending order exactly once (`src/farmbench/tools/registry/infrastructure.ts:1048-1086`), so M-63-1's "no activation alias" is not confirmed. Caller-design validation is **not** present (`field-work.ts:1404-1413`), so TD-01 is re-reported as D-02.

---

## Medium

### D-01 - Tile repair is capitalized to `structures` instead of expensed

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/infrastructure.ts#repair_tile` (`infrastructure.ts:1030-1044`) and `src/farmbench/engine/crop-interventions.ts#applyTileRepairCompletion` (`crop-interventions.ts:190-209`).
- Why: a repair restores an existing asset, yet the cost debits `structures` and credits cash. NAV is unchanged and no expense is recognized, so storm damage never reduces profit - the tiled field is effectively insured for free and the structures balance overstates real value.
- Exact fix: post repair cost to `repairs` (expense) with a `cash` credit in both paths; keep installation capitalized to `structures`.
- Positive regression: a 7,600 c repair lowers equity by 7,600 c and leaves NAV lower than before except for the restored service.
- Negative regression: installation still debits `structures` and never touches `repairs`.

---

## Low

### D-02 - `install_tile` accepts caller design fields but installs the default and never validates them

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/field-work.ts:1404-1447`.
- Why: `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition` and `waterwayCondition` are echoed in `ignoredArgs` while `system = DEFAULT_TILE_SYSTEM` is always installed. `TILE_DESIGN_BOUNDS`/`validateTileSystem` (`src/farmbench/engine/tile-drainage.ts:78-141`) have no public-surface caller, so the documented bounded-design behavior is absent. (The prompt claimed this was resolved; current source does not validate.)
- Exact fix: parse and validate the caller design against `TILE_DESIGN_BOUNDS`, rejecting out-of-band values with a named bound, or remove the keys from the surface and say the design is fixed.
- Positive regression: an in-bounds 10 m / 1.5 m / 20 mm design is installed and visible in `get_drainage_status`.
- Negative regression: a 100 m spacing is rejected with a named bound, and no cash moves.

### D-03 - `install_tile` derives cash by subtraction instead of from the ledger

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/field-work.ts:1471-1478`.
- Why: `cashCents: state.finance.cashCents - costCents` persists any pre-existing cash/ledger drift, unlike the recompute used by other money paths in the same registry.
- Exact fix: `cashCents: accountBalanceCents(ledger, 'cash')`.
- Positive regression: cash equals the ledger cash balance after install.
- Negative regression: an insufficient-funds call changes nothing.

### D-04 - A blowout silently clears a deliberate outlet block

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` (`tile-drainage.ts:592-611`).
- Why: `outletBlocked: false` overwrites the agent's controlled-outlet decision without a notice.
- Exact fix: preserve `outletBlocked` (repair already clears it) or emit a notice when resetting.
- Positive regression: a blocked outlet stays blocked after a blowout until repaired.
- Negative regression: `repairTileBlowout` still clears both flags.

### D-05 - `get_drainage_status` names a non-existent enabling tool

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/infrastructure.ts:987-993` (`enablingTool: 'manage_water'`).
- Why: the registered tool is `manage_water_ops`; `manage_water` is only its action metadata (`src/farmbench/tools/registry/water-operations.ts:89-90`). An agent that follows the string gets an unknown-tool rejection.
- Exact fix: return `'manage_water_ops'` (optionally with `actionHint: 'outlet|block|unblock'`).
- Positive regression: the named tool resolves in the dispatcher.
- Negative regression: other enabling strings (`install_tile`, `repair_tile`) are unchanged and still resolve.

### D-06 - Controlled-drainage retention is applied in three layers

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/tile-drainage.ts#outletControlFactor` (`tile-drainage.ts:7-15`), `#tileDrainageForSoilWater` (`:222-240`), `src/farmbench/engine/soil.ts#updateSoilWithFlux` (`soil.ts:538-551`).
- Why: retention reduces the design coefficient, the excess-water baseline and the gravity-drainage term, so the water actually held back exceeds the published 35-60% band (`src/farmbench/engine/water-operations.ts:764-777`). Direction is safe (more retention) but the advertised setting is not the effective one.
- Exact fix: apply retention once - e.g. only in `updateSoilWithFlux` - and pass the raw coefficient to `tileDrainageForSoilWater`, or publish the composed effective retention.
- Positive regression: a controlled outlet retains the documented share of potential drainage (measured as drained mm vs free outlet on the same soil).
- Negative regression: a free outlet drains exactly as today.

### D-07 - Tile condition decays with no maintenance path

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/tile-drainage.ts#decayTileCondition` (`tile-drainage.ts:638-650`, floor 0.35) called yearly by `automation.ts:316-347`; the only restore path is `repairTileBlowout` after a blowout (`:625-635`).
- Why: a low-condition tile permanently throttles drainage (coefficient x condition) and raises blowout probability, but no tool inspects/cleans or reconditions it; the persona can only wait for a blowout.
- Exact fix: add a priced `maintain_tile` action (or let `repair_tile` accept a non-blowout degraded tile at an engine-quoted cost) and publish the condition in status.
- Positive regression: a 0.35-condition tile can be cleaned to >= 0.9 for a quoted cost.
- Negative regression: a blowout still requires the blowout repair path and no double charge occurs.

### D-08 - The auto-queued blowout repair is a `construct` order that is unbound at creation

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/agronomy-field-weather.ts:215-262`.
- Why: the order is created with `operation: 'construct'` and no machine/operator, so it only dispatches when the scheduler can bind a construct-capable machine and qualified operator; on a farm without one it stays queued while drainage stays throttled at 15%. The direct `repair_tile` tool (D-05's sibling) is a working activation path, so this is friction, not a blocker.
- Exact fix: bind the order to a repair-capable resource or auto-assign the owner/implement at creation, and surface the queued order id in the blowout alert.
- Positive regression: a blowout order appears with a bound resource or an explicit activation hint and completes within a tick.
- Negative regression: no duplicate order is created while one is pending.

### D-09 - `pondDepthMm` has two writers with different inputs

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/agronomy-field-weather.ts:339-360` (quarter-day runoff and real infiltration capacity) and `src/farmbench/engine/automation.ts:330-345` (full daily rain and the tile design coefficient as infiltration).
- Why: the same persisted field is overwritten each tick and each night by formulas with different time bases and infiltration inputs, so the published pond depth is not reproducible from one authority.
- Exact fix: derive once (prefer the agronomy flux) and have the Night pass persist the agronomy value or only its advisory.
- Positive regression: pond depth after a rain equals the agronomy flux value on the same tick regardless of which pass wrote last.
- Negative regression: a dry day still reports 0.
