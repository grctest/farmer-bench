# Stage 10 — Interaction with the crop and enterprise served

**Stage verdict: Fully functional** (with one deprecated alias, Low)
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher completion path is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). Source shows in-window roll halves crust loss and no fake calibration; ROLL-CRUST-LOOP resolved.

## Requirement
`applyFieldOperationCompletion`/`applyCropWorkOrderCompletion` move `crustingEmergenceLossFraction`, `crustingStandFactor`, emergence and residue-contact state; observation reports before/after risk; wrong crop/outside window consequential or refused; rolled field persists through `runTick`.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Roll completion writes crop state | Pass | `crop-operations.ts:2166-2294` (`order.operation === 'roll'` branch) | On completion: `residueKgHa × 0.9`, `lastRollYearIndex/Day` stamped, `cropStand` patched with `crustRain48hMm`, `crustLossPct`, `emergedPlantsPerAcre` (recovery), `yieldPotentialPerAcre × 1.025` in-window / ×0.97 if wet, `crustLossPosted/Count`. |
| Crust curve live authority | Pass | `timing-curves.ts#crustingEmergenceLossFraction` (450-), `advanceCrustLossAccumulator` (crop-operations.ts) | In-window fit pass sets `breaksCrust: earnsBonus` → halves accumulator loss; wet pass adds loss. Curve is the calibrated authority. |
| Residue contact / wrong crop | Pass | `machine-capability.ts:540-559` crop-scope gate (`enablingTool: 'configure_machine'`), roll branch notices | Out-of-window roll returns `ROLL_WINDOW_CLOSED` notice with the window bounds and `manage_work_windows` hint; pre-plant pass returns `ROLL_PRE_PLANT` ("establishment leg claimed at sowing"). Not silent. |
| Observation before/after | Pass | `observe-views.ts:3828-3849`, roll notices | `get_field_status` exposes `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended` after the pass; notices state the change and window. |
| Persistence across tick/phase | Pass | `crop-operations.ts` writes `fields[fieldIndex]`, `runTick` (`tick.ts#runTick`) applies systems and invariants | Rolled field state is persisted in `state.fields`; no phase-boundary revert path found. |
| Deprecated alias | Low (open) | `timing-curves.ts#crustingStandFactor` (236-248) | Deprecated alias delegating to `crustingEmergenceLossFraction(rain, 'loam')`; grep over `src/` finds **no live caller** — definition only. ROLLER-R-02. |

## Complete trace
- **Public tool/action + schema:** work-order completion path (`order_operation_work_order` → activate → Night/day progress → `applyFieldOperationCompletion` in `crop-operations.ts`, with `applyCropWorkOrderCompletion` in `crop-completion.ts`); read `get_field_status`, `get_crop_guide`.
- **Registration / availability predicate:** roll work order bound via `machineCapabilityVerdict`; crop-scope gate at activation; roll window from persisted planting date.
- **Handler:** roll branch in `applyFieldOperationCompletion` reads persisted stand/soil and applies crust/emergence/residue/yield effects with single-use-per-stand guard (`rollLegAvailable`).
- **Engine mutation:** `field.cropStand` crust/emergence fields, `field.residueKgHa`, `field.lastRollYearIndex/Day`, notices.
- **Scheduler/Night caller:** `runTick` canonical order includes scheduler (work-order progress) and machinery/observation; crop completion runs on work-order completion.
- **Persisted state / invariants:** field/stand state persisted; invariants at effect/tick boundaries; roll pass is single-use via `lastRollYearIndex/Day`.
- **Observation / alert:** `crustLossPct`/`emergedPlantsPerAcre` in `get_field_status`; `ROLL_PRE_PLANT`/`ROLL_WINDOW_CLOSED` notices with enabling tools.
- **Ledger / NAV settlement:** no direct cash leg; yield/emergence effects flow into crop outcome scoring through standard seams.
- **Exact source symbols:** `engine/crop-operations.ts#applyFieldOperationCompletion` roll branch, `#crustLossAccumulatorFor`, `#crustIncidentView`, `#advanceCrustLossAccumulator`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/timing-curves.ts#crustingEmergenceLossFraction`, `#crustingStandFactor`; `engine/observe-views.ts:3828-3849`; `engine/tick.ts#runTick`.

## Resolved since prior audit
- **ROLL-CRUST-LOOP (historical):** resolved — current `crop-operations.ts` roll branch changes crust/emergence/residue state; an in-window fit roll halves crust loss (`breaksCrust: earnsBonus`), a wet roll adds it. Confirmed from current source.

## Findings
- **ROLLER-R-02 (Low, open)** — `crustingStandFactor` is a deprecated alias with no live caller; see [findings-and-fixes.md](findings-and-fixes.md). This is localized drift, not a broken loop.

Back to the [pack index](README.md).
