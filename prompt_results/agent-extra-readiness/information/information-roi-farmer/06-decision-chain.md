# 06 — Decision chain: does a paid purchase change a real action? (seed-1 A/B)

**Question.** In the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?

**Stage verdict: YES on the whole-field path, NO on the default zoned field.** On the whole-field path a paid `scout_field_visit` that reads above the economic threshold unlocks a real `spray_field` work order that the baseline cannot book (`ENABLING_TOOL_REQUIRED`). On the default seed-1 field `F-001` (two management zones) the planted stand lives per zone and `field.cropStand` is undefined, so the treatment and gate are bypassed (finding H1). The sensor, subscription and strip trial do not change any engine-side decision on their own.

## A/B design (seed 1, dispatcher, short window)

Full 365-day dispatcher seasons cost ~10 s+ per simulated day in this environment, so the A/B uses the decision window instead of a whole year (see `verification.md`):

- `probes/probe-11-short-window-ab.seed1.ts` — both arms warm-start the clock at day 100 (the April planting window), plant `corn_early` on a zoned-stripped `F-001` (whole-field path), and then run the decision window through day 124.
- **Baseline** (`arm=baseline`): no purchases; on each day from day 103 onward it attempts `spray_field` (herbicide-broadleaf, 1.2 L/ac, `W-owner`).
- **Paid** (`arm=paid`): on day 103 buys `buy_sensor` (soil_moisture_probe), `subscribe` (agronomy_service), `run_strip_trial` (corn, 1 year, 2 reps), `buy_ppe` (applicator_respirator) and configures the sprayer; runs `scout_field_visit` (focus `weed`) then attempts `spray_field` each day until it books.

## Observed (seed 1)

`probes/probe-11-short-window-ab-baseline.seed1.err` / `.out` and `probes/probe-11-short-window-ab-paid.seed1.err` / `.out`.

| Day | Baseline | Paid |
|---|---|---|
| 103–111 | `spray_field` → `PRECONDITION_FAILED` (`SMOKE_RESTRICTED` / `DRIFT_RISK_EXCEEDED`) | same weather blocks |
| 112 | `spray_field` → **`ENABLING_TOOL_REQUIRED`** (`code: SCOUT_REQUIRED`, enabling tools `scout_field`, `scout_field_visit`) | `scout_field_visit(weed)` → `treatment: { treat: true, economicThreshold: 0.079, currentPressure: 0.166, profileId: "waterhemp" }`; `spray_field` → **`OK`**, work order `WO-002` created (`status: active`) |
| 124 | no spray work order; `scoutingHistory: null` | `WO-002` `spray` **`status: complete`**, `progressPct: 100`; `scoutingHistory` persists the treatment |

- The deciding input was the paid scouting read: without it the gate returns `ENABLING_TOOL_REQUIRED`; with it the same tool call books the spray.
- The sensor (`sensors: 1`), subscription (`subscriptions: 1`) and strip trial (`stripTrials: 1`) were all purchased and persisted, but did not by themselves change any work order.

## Live caller chain for the decision

1. `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts`, order 81) computes `treatment` from `pestTreatmentDecision` and calls `appendFieldScoutingObservation(field, toScoutingObservationState(record, treatment))` → writes `field.scoutingHistory`.
2. `spray_field` (`src/farmbench/tools/registry/field-work.ts`, order 15) calls `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`), which reads `field.scoutingHistory` and compares `treatment.treat`.
3. `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`) books the spray order; `configure_machine` binds the sprayer (`sprayer_pull_60ft`) to the power unit (`row_crop_tractor_150`).
4. Settlement path: `src/farmbench/engine/crop-operations.ts` applies `scoutingEfficacyFactor(hasRecentScouting(...))` to the completed spray, and `src/farmbench/engine/crop-completion-harvest.ts` calls `pestSettlementEconomics` (`src/farmbench/engine/pests.ts#pestSettlementEconomics`) at harvest.

## What does not reach a decision

- **Default zoned field:** `probe-10-zoned-field-bypass.seed1.out` shows `afterPlant.fieldCropStandStage: null`, `zoneStages: ["emergence","emergence"]`, `scout_field_visit` with **no `treatment`**, `scout_field` → `NO_CROP`, and `spray_field` passing the scouting gate (only weather stopped it). On the default farm, paid scouting changes nothing.
- **Strip trial:** no in-season confident variety decision (`probe-05`; see [05-trial-output.md](05-trial-output.md)).
- **Nutrient/moisture/stand scouting foci:** no engine consumer reads them; only the agent's own reasoning.
- **Weather blocking:** the seed-1 spring smoke/drift gates blocked every spray attempt days 103–111; the decision could only be booked on day 112 (finding L3).
