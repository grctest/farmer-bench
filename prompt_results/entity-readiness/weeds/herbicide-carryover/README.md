# FarmBench entity audit — herbicide carryover

Audit of the single **herbicide carryover** entity (a 0–1 soil residue that decays daily by organic matter) against the public-tool agent loop for `prompts/plan-prompt/weed-02-herbicide-carryover.md`. Re-derived from current source on 2026-12-29.

## Overall verdict

**Enforced and verified** (all findings HC-01..HC-07 implemented and covered by committed regression tests; see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md)).

- **Technical support — Complete.** The residue is persisted engine state (`FieldState.herbicideCarryover`, 0–1), the decay tick is live, the planting-time plant-back gate is live and now anchored on the persisted herbicide stamp (a fungicide/insecticide pass never resets it), a **zoned** spray writes the field scalar through `applyZonedSprayFieldSettlement`, only **herbicide** products add residue (insecticide/fungicide no longer do), `scout_field` and `get_field_status` publish the residue, band, plant-back days and days-to-safe, and the carryover alert's `enablingTool` resolves to `get_field_status` which carries the same numbers. Weed-pass activation preflights cash and the mechanical weed rejections publish `enablingTool`.
- **Economics — source-derived, regression-tested.** The residue feeds `soilMemoryYieldFactor` (up to 10 %) in the daily quality product and `plantingFitness` (up to 15 %) at planting, in addition to the hard plant-back gate. The weeding-ladder economics and the per-acre charge are verified by test; a fixed-seed 365-day dispatcher run was not executed in this pass.

### Original audit verdict (kept for history)

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support — Partial.** The residue is persisted engine state (`FieldState.herbicideCarryover`, 0–1), `decayHerbicideCarryover` has a live tick caller in `agronomy.ts` that writes the decayed value every tick, the planting-time plant-back gate is live (`plant_field` → `PLANT_BACK_RESIDUE` via `carryoverPlantBackMet`), the mechanical/chemical ladder economics are live and charge the published per-acre cost through a real work order (`weedCompletionCharges` → `settleAgronomyCharges`), and `buildObservation` / `get_field_status` publish the residue, band, engine plant-back days and days-to-safe. However, the only writer runs in the whole-field completion that the zoned path skips, so the canonical two-zone opening never accumulates residue; the writer is also product-blind (insecticide/fungicide increment carryover), and the plant-back clock is derived from the latest completed spray of any product rather than the latest herbicide or the persisted plant-back stamp.
- **Economics — source-derived only; not runtime-probed.** The residue is economically consequential at settlement: it feeds `soilMemoryYieldFactor` (up to 10 %) in the daily quality product and `plantingFitness` (up to 15 %) at planting, in addition to the hard plant-back gate. No fixed-seed 365-day dispatcher run was executed (no operator authorization for a probe), so terminal cash, yield and entity profitability are **not** established.

## Audit configuration (fixed for every claim in this report)

| Item | Value |
| --- | --- |
| Seed | `herbicide-carryover-audit-2026` |
| Ruleset | `realism_v1` (the only shipped ruleset) |
| Opening scenario | `buildStartingState(catalog)` — `F-001` (`home_place_40`, 40 ac, 2 opening strip zones, gridRef), opening cash 10,000,000 ¢, operating line 5,000,000 ¢, starting fleet with tractors but no weeder, hoe or sprayer |
| Horizon | 365 crop days / 1,460 ticks, four phases per day (morning, afternoon, evening, night) |
| Persona | An AI agent managing `F-001` for one full season through the public dispatcher: read state → scout → choose tool → pay → verify persistence → repeat across the year boundary |

## Evidence classes used

| Class | Meaning |
| --- | --- |
| **source-verified** | Read directly from current `src/`/`lat.md/` in this session (file/symbol cited). |
| **committed-artifact** | A committed test or fixture asserting the behaviour (not re-executed here). |
| **runtime-probed** | Observed by executing a fixed-seed dispatcher run. **None** in this report. |
| **historical** | Prior report text; used only to locate IDs/probes, never to establish current status. |

No `bun test`, full check chain or live model provider was run.

## Report map

| File | Contents |
| --- | --- |
| [stage-1-identity-and-state.md](stage-1-identity-and-state.md) | Entity identity, engine-derived state, bounds and exposure |
| [stage-2-dynamics-and-live-callers.md](stage-2-dynamics-and-live-callers.md) | `decayHerbicideCarryover` formula and live caller |
| [stage-3-advisory-separation.md](stage-3-advisory-separation.md) | Plant-back gate boundary and missing advisories |
| [stage-4-control-decision-and-economics.md](stage-4-control-decision-and-economics.md) | Ladder decision, work order and published cost |
| [stage-5-cross-season-persistence.md](stage-5-cross-season-persistence.md) | Persistence across tick, phase and year boundary |
| [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Observation, status, scouting and alert thresholds |
| [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) | Rejection codes, non-destructive paths, recovery |
| [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) | Profit reconciliation, invariants, repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fix and regression scenarios |
| [verification.md](verification.md) | Method, source anchors and explicit non-claims |

## Findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| [HC-01](findings-and-fixes.md) | High | Zoned spray completion never writes `herbicideCarryover` (entity dead on the canonical opening) |
| [HC-02](findings-and-fixes.md) | High | Any labelled spray (insecticide/fungicide included) writes herbicide carryover |
| [HC-03](findings-and-fixes.md) | Medium | Plant-back clock uses the latest spray of any product and ignores persisted plant-back stamps |
| [HC-04](findings-and-fixes.md) | Medium | `scout_field` omits carryover and the carryover alert's `get_crop_guide` target does not price it |
| [HC-05](findings-and-fixes.md) | Low | No insufficient-cash gate for weeding-pass charges (post-completion debit only) |
| [HC-06](findings-and-fixes.md) | Low | `weedLadder` catalog override seam is unreachable (`weedLadderSource` is always `constants`) |
| [HC-07](findings-and-fixes.md) | Low | Mechanical weed rejections omit `enablingTool` |

