# Findings and fixes — tile-drainage-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-63-2

**Severity:** Medium · **Stage:** 6, 7

**Finding (source-verified; re-confirmed against current source).** No drainage workable-days or persona NAV counterfactual is published; `V6_PERSONA_LENS_IDS` (`lifecycle-drivers-environmental.ts:1592-1747`) has no drainage lens and the reference baseline is a dated committed artifact with seed 1 unprofitable.

**Current symbol.** `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact)

**Fix (exact symbol).** Add a paired tiled-vs-control lens with workable-day and NAV deltas on a profitable seed and a reviewed floor.

**Positive regression (proposed).** A tiled arm shows a positive workable-days/NAV delta.

**Negative regression (proposed).** A blocked-outlet arm shows a non-positive delta and the check fails closed.

Severity tally (open): Medium 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-63-1 — resolved (source-verified).** Closed by: engine/agronomy-field-weather.ts#blowoutProbabilityForField gives the storm roll a field-derived slope, and tools/registry/infrastructure.ts#repair_tile now finds and completes a bound `repair_tile` work order with one engine-derived debit (registry/infrastructure.ts:955-985).

Carried from the prior audit (still confirmed closed):
- **L-63-1:** `observe-views.ts#projectFieldBlocks` (lines 1586-1602) populates drainage fields from `field.drainage`; `buildObservation` no longer declares empty drainage fields.
- **TD-01:** `install_tile` validates caller design against `TILE_DESIGN_BOUNDS` (spacing/depth/coefficient).
- **TD-03:** `drainageNightEffects` has a live caller at `automation.ts#runNightAutomations` (line 212).

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — tile-drainage-farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| M-63-1 | Medium | 4 | A storm blowout auto-creates an unbound `construct` work order with `effectData.kind:'repair_tile'` (no machine/operator) at `agronomy-field-weather.ts:182-195`. `activate_work_order` can bind a state-supplied machine+operator (`registry-work-order-activation.ts:129-188`), and direct `repair_tile` exists, but there is no `repair_tile` activation alias and no auto-binding; while the order is pending, `repairPending` suppresses further blowout rolls (`agronomy-field-weather.ts:131-137`) leaving drainage throttled at 15%. | `agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `scheduler/work-orders.ts#createWorkOrder`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `tools/registry/infrastructure.ts#repair_tile` | Bind a state-derived machine/owner when creating the repair order, or add a `repair_tile` activation alias that brings the unbound order to `active` and charges the engine-derived cost once. | A blowout order auto-binds an owner and reaches completion with one debit. | With no free machine the order stays `proposed` with an enabling tool and no cash charged; duplicate orders are not created. |
| M-63-2 | Medium | 6, 7 | No drainage workable-days or persona NAV counterfactual is published; `V6_PERSONA_LENS_IDS` (`lifecycle-drivers-environmental.ts:1592-1747`) has no drainage lens and the reference baseline is a dated committed artifact with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Add a paired tiled-vs-control lens with workable-day and NAV deltas on a profitable seed and a reviewed floor. | A tiled arm shows a positive workable-days/NAV delta. | A blocked-outlet arm shows a non-positive delta and the check fails closed. |

Severity tally: Medium 2. Total 2.

## Now fixed / resolved (verified in current source)

- **L-63-1:** `observe-views.ts#projectFieldBlocks` (lines 1586-1602) populates drainage fields from `field.drainage`; `buildObservation` no longer declares empty drainage fields.
- **TD-01:** `install_tile` validates caller design against `TILE_DESIGN_BOUNDS` (spacing/depth/coefficient).
- **TD-03:** `drainageNightEffects` has a live caller at `automation.ts#runNightAutomations` (line 212).
