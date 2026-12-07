# Stage 6: Decision chain

In the paid run, does at least one purchase change a work order, input rate or lot choice versus the baseline?

- Stage gate: Effective
- Verdict: Partially functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Scouting information feeds a work-order gate | Pass | `field-work.ts:400` → `sprayThresholdBlock` (`field-work-resistance.ts:120`) |
| Spray gate requires a fresh matching read | Pass | `field-work-resistance.ts:128-202` |
| Imagery (a purchased info product) changes input rate | Pass | `imagery.ts:308-315` variable irrigation |
| Sensor/subscription fidelity reaches observations | Pass | `info-economy.ts:642-660` noise multipliers |
| Strip-trial recommendation changes a work order | **Fail** | no consumer (stage 5) |
| A/B decision delta actually measured | **Not run** | no dispatcher probe authorized |

## Trace

- Tool/schema: `scout_field_visit`, `run_strip_trial`, `buy_sensor`, `subscribe`, downstream spray/plant.
- Registration/availability: as stages 3-5.
- Handler: purchase handlers.
- Engine mutation: history/records; downstream tools read them.
- Scheduler/Night caller: trial settlement; spray gate at booking.
- Persisted state/invariants: `field.scoutingHistory`, `state.stripTrials`.
- Observation/alert: scouting/trial alerts.
- Ledger/NAV: purchase debit; downstream decision changes cash.
- Source symbol: `src/farmbench/tools/registry/field-work.ts:400`
- Evidence class: source-verified

## What works

Scouting is a genuine decision input: a fresh matching read is required, so spending on a scout can change whether a spray work order is allowed. Imagery changes a persisted input rate.

## What is broken or missing for an AI agent

The trial path cannot change a decision on its own, and no A/B has measured whether the scouting-driven change improves settlement. Tracked as [F09-01](findings-and-fixes.md#f09-01); the settlement measurement is the gap in stage 7.
