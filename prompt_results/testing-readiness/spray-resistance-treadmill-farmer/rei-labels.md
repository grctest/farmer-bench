# Path 5 — REI and label gates

**Verdict: Partial.** REI defers work and label cuts are priced, but neither is a hard block on the standard spray path.

## Design intent

`lat.md/crop-operations.md#Interventions` says `reiEntryOutcome` handles re-entry; `lat.md/compliance-trade.md#Application label checks` presents `checkApplicationLabel` as "the single gate"; `lat.md/tool-domains.md#Work-order tools` names `BLOCKING_LABEL_REASONS`. `lat.md/simulation.md#Phase clock` and `lat.md/compliance-trade.md#Documents and label constraints` frame labels as data-enforced.

## What the code actually does

- REI check: `src/farmbench/engine/application-constraints.ts:926` `reiUntilTickFromHours(tick, 12) = tick + ceil(12/6) = tick + 2` (`:938-940`); `:914` `reiEntryBlocked`. Settlement writes `field.rei` at `src/farmbench/engine/crop-operations.ts:620-650`.
- REI is enforced at activation: `src/farmbench/tools/registry-work-order-activation.ts:352-379` returns `SAFETY_BLOCK` (`reason: 'rei_active...'`) unless a supervisor override is logged, in which case `reiOverrideConsequence` (`application-constraints.ts:958`) posts a spray-label violation, fatigue/morale loss and a 2-day worker injury. `src/farmbench/engine/crop-interventions.ts:311` `reiEntryOutcome` implements the same consequence model.
- **Soft on the fast path:** `createSprayWorkOrder` (`registry-work-orders.ts:1100-1122`) tries to bind a machine/operator; when REI is active the work is **queued** with `queuedReason: 'SAFETY_BLOCK'` rather than rejecting the call. A later scheduler pass can run it once REI expires (2 ticks ≈ half a day).
- Labels: `src/farmbench/tools/work-order-label-checks.ts:85` `applySprayLabelChecks` records every violation but ignores `first.allowed`. `registry-work-orders.ts:1080-1081` states verbatim: "Label compliance is evaluated here but recorded, never blocking". Only `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}` (`:224`) block, and only in the `realism_v1` zone path via `checkZoneSprayBlocks` (`:260`), using **agent-supplied** legal context (`:1038-1066`). `stageAllowed` (`application-constraints.ts:214`), `bufferMet` (`:168`) and `checkApplicationLabel` (`:312`) are pure helpers on that path.

## Measured outcomes (seed 1)

- `probe-rei-gate.ts` injected an active REI window (`untilTick = now + 2`): `spray_field` with machine/operator returned **`OK`** with `reason: 'rei_active: field is inside its re-entry interval'`, `queuedReason: 'SAFETY_BLOCK'`, `workOrderStatus: 'queued'` — a deferral, not a rejection.
- `probe-mechanics.ts` label-rate sprays emitted `rainfast_not_met`, `plant_back_interval`, `under_rate`, later `annual_rate_exceeded` warnings, yet every order booked (`OK`). `probe-outcome.ts` full season: **223 violations, 222 `INSPECTION_FINE` notices** via `src/farmbench/engine/finance/compliance-night.ts:18` (10% seeded nightly lottery with repeat escalation), and the treadmill season still completed.

## Cross-relevance

- `agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md` **PA-10** ("label checks mostly non-blocking") and `stage-5-targeted-intervention.md` item 3 record this; confirmed still open.
- `agent-readiness-v2/crops-only-farmer/stage-4-tending.md` lines 18/29 note REI/label checks are implemented but "use notices/warnings rather than hard errors" — confirmed, with the added `SAFETY_BLOCK` queuing detail.
- `testing-readiness/noncompliant-corner-cutter-farmer/findings-and-fixes.md` **NC-3** covers off-label booking and the pricing-vs-blocking contradiction.

## Fix direction (prose only)

Decide the contract explicitly: if labels must block (prompt section 3.1), have `createSprayWorkOrder` return `LABEL_VIOLATION` with `checkApplicationLabel`'s first reason before booking in `standard`, and widen `BLOCKING_LABEL_REASONS` for zoned sprays; derive legal context (crop stage, last spray tick, buffer geometry) from state instead of agent args. For REI, return an explicit rejection code from `createSprayWorkOrder` rather than a silent `OK`+queue, and ensure the scheduler's re-dispatch cannot run the order inside the window. Do not weaken `REI_OVERRIDE_MODES` or the violation consequence.
