# Stage 8 — Evidence and settlement

## Question

Does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

## Intended contract (docs)

`lat.md/agent-readiness.md` says each persona audit compares design docs against shipped handlers, tool registration and a fixed-seed dispatcher run, recording "what works, what blocks an agent, and the exact fixes." `lat.md/design-decisions.md#Evidence over claims` requires collected artifacts rather than prose assertions. `lat.md/precision-agronomy.md` is the source of the ROI promise.

## What works

- The end-to-end chain is functional as plumbing: orientation tools → four real purchase tools → cash debits → persisted sensor/subscription/scouting/trial records → real spray work orders → 365-day settlement → NAV/cash/lot reads. No tool is missing, dead on dispatch, or notice-only at the cash-movement layer.
- The fixed-seed A/B is reproducible from `probes/` and `evidence/`; all four purchase debits, the 40-day fidelity sweep, the day-146 gate contrast, the sensor NAV check and the full-season diff were observed, not inferred.
- `get_value_of_information` correctly describes the portfolio without mutating state (stage 2), matching its published contract.

## What is broken or missing for an AI agent

- **The A/B verdict is negative on the audit's own lens.** There is no observable decision delta: 0/40 treatment or spray-gate flips, identical lot choice, identical work-order count, and a settlement outcome that is worse by 71,379¢ cash and 26,847¢ NAV. Paid information is pure cost plus a NAV-accounting artefact, exactly the failure mode the prompt says to treat as a finding rather than a pass.
- **The single most load-bearing promise is unmet.** `lat.md/precision-agronomy.md#Scouting/#Strip trials` claims information is converted into better decisions; on the live path the better (lower-noise) observation is never an input to the decision (`pestEpidemiologyAdvice` uses hidden truth), the paid visit cannot gate a spray (no `treatment`), and the trial result is never consumed and never settles in-season.
- **The audit leaves three open seams worth naming explicitly:**
  1. `settleStripTrialsNight` writes `resultYieldPerAcre` that only invariants read — an advisory settlement artifact.
  2. `infoValueToolEntries` duplicates three real tools under new names, so the descriptive group looks larger than it is.
  3. The sensor NAV bucket mislabels a rain gauge as a soil-moisture probe, producing an unearned paper gain that could mask the real cost of information in scoring.
- **Profitability is not the lens.** Both arms lose cash over the year; that is the known external-calibration gap documented in `lat.md/agent-readiness.md`, not evidence for or against information ROI. The relevant delta is the *difference* between arms, and it is negative.

## Fix (priority order)

1. Make observed (paid) information an input to `pestEpidemiologyAdvice` and to every scouting entry's `treatment`, then verify at least one seed-1 threshold-crossing day flips the spray work order.
2. Settle strip-trial results within the scored year and wire them into `createPlantingWorkOrder`'s variety choice.
3. Correct the sensor NAV residual/kind mapping so a purchase cannot raise NAV without a decision effect.
4. Add `information` state and purchase levers to `buildObservation` / `get_profit_levers`, and add `spendCents`/`realizedRoiCents` to `get_value_of_information`.
5. Keep this A/B as a regression scenario (`probes/ab-season.ts`) so a future fix must demonstrate a real decision delta before the "information ROI" claim is re-published.

## Evidence citations

`evidence/ab-season.json`, `evidence/wide-scan.json`, `evidence/gate-contrast.json`, `evidence/nav-sensor.json`, `evidence/discover.json`; source: `src/farmbench/tools/registry/field-work.ts#pestEpidemiologyAdvice`, `#sprayThresholdBlock`; `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`, `#toSensorState`; `src/farmbench/engine/strip-trials.ts#settleStripTrialRecord`; `src/farmbench/engine/scoring.ts#sensorCapitalCents`; docs: `lat.md/precision-agronomy.md`, `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/design-decisions.md`.
