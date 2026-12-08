# Verification

## What was verified

- Event lifecycle symbols `rollEvents`, `stageForTick`, `isEventActive`, `scoreEventResponse`, `createEventSystem` exist; magnitude/breadth symbols and the 1.5 ceiling exist (source-verified).
- `isEventActive` uses inclusive start / exclusive expiry (source-verified).
- `eventLossCents` bounds the loss by exposure and compound factor 2 (source-verified).
- Compound disaster campaigns and schedules exist and are consumed by the weather/event systems (source-verified).
- Work-window generation, Night caching, assessment and the field-work gate exist (source-verified).
- Incident playbooks, open/respond/Night-loss/alerts exist and post balanced ledger entries (source-verified).
- Disaster-aid notice/document/acre/cap checks exist and are state-backed (source-verified).
- `STRESS_SCENARIO_PACKS` and `SCENARIO_FAMILIES` exist (source-verified).

## What was not verified

- No runtime probe: no dispatcher probe authorized, no tests, no model provider, no lat CLI. Survival under extremes is a runtime question and was not answered.
- Compound-disaster schedules and event probabilities were not simulated.
- Damage factors were sampled, not exhaustively traced across every crop path.
- EVT-01 and EVT-02 are proven by source and grep, not by executing a claim.

## Search queries

- `grep -n "export (function|const) (rollEvents|stageForTick|isEventActive|scoreEventResponse|createEventSystem|eventMagnitude|EVENT_MAGNITUDE_CEILING|stockOutImpact|eventLossCents|extremeEnabled|CALIBRATED_EXTREMES)" src/farmbench/engine --include *.ts`
- `grep -n "COMPOUND_DISASTER_CAMPAIGNS|compoundDisasterSchedule|activeCompoundDisasters" src/farmbench --include *.ts`
- `grep -n "rollEvents\(|compoundLossFactor\(|compoundEventFactor\(|scoreEventResponse\(|eventLossCents\(|stockOutImpact\(|stageForTick\(|isEventActive\(|summarizeEventBreadth\(|eventStage\(" src/farmbench --include *.ts`
- `grep -n "assessWorkWindow\(" src/farmbench --include *.ts`
- `grep -n "responseScore|responseBasis|scoreEventResponse" src/farmbench --include *.ts`
- `grep -n "DISASTER_AID_LAG_DAYS" src/farmbench --include *.ts`

## Evidence summary

Counts: Medium 2 (EVT-01, EVT-02), Low 3 (EVT-03, EVT-04, EVT-05), Critical/High 0. All source-verified.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".

## Enhancement pass

### Re-verified (source-verified)

- EVT-01: `tools/registry/emergency-response.ts:72-92` returns
  `responseScore`/`responseBasis` in the envelope only; `engine/events.ts:1376-1393`
  is the grader; `engine/scoring.ts` has no event-response input.
- EVT-02: `engine/disaster-aid.ts:507` clamps `dueDay` to 365 (constants `:43`,
  `:53`). Corrected: `tools/registry/disaster-aid.ts:266-268,287-299` does carry
  `dueYearIndex`/`dueDay` into the scheduled grant, so the clamp is the cause.
- EVT-03: `events.ts:484-497,500-522` and `events-breadth.ts:110-125` have no
  caller in `src/farmbench`; only `api-manifest.json:904` exports `rollEvents`.
- EVT-04: `work-windows.ts:200` vs `:253,:280`; read-only callers
  `observe-views.ts:1800`, `observability.ts:2779`; `field-work.ts:179-188`
  passes `sprayTrafficable` explicitly.
- EVT-05: `emergency-response.ts:565-576` duplicates
  `events.ts:1426-1439`; a second combiner exists at `events.ts:1442-1448`.
- NEW-01: `events.ts:531` sets `HEAT_DOME_REQUIRED_HOT_DAYS = 1`, used at
  `:783-788` and `agronomy.ts:1816,1906`.

### Not re-verified

- No runtime, test runner, provider or lat CLI was used (brief constraint).
  Event probabilities, damage factors and solvency under extremes remain
  unmeasured. The repair of the aid receivable was not executed.
- The heat-dome finding's canonical ownership (`heat-dome-extreme/H-01`) comes
  from `prompt_results/_synthesis/01-verification-log.md` row 5, not from
  re-running that report.

### Read/grep queries used

- `grep responseScore|scoreEventResponse|eventResponse` in `engine/scoring.ts`.
- `grep rollEvents|stockOutImpact` over `src/farmbench` and `engine`.
- `grep assessWorkWindow\(` over `src/farmbench`.
- `grep workWindowGate\(` over `src/farmbench`.
- `grep HEAT_DOME_REQUIRED_HOT_DAYS` in `engine`.
- `grep dueDay` in `engine` and `claimNoticeMet` in `engine/disaster-aid.ts`.
- Reads: `events.ts:478-609,760-814,1360-1448`; `events-breadth.ts:100-154`;
  `disaster-aid.ts:30-69,160-279,340-512`; `tools/registry/disaster-aid.ts:1-324`;
  `tools/registry/emergency-response.ts:50-109`; `emergency-response.ts:545-614`;
  `work-windows.ts:180-329`; `tools/registry/field-work.ts:160-209`;
  `observe-views.ts:1790-1807`; `tools/registry/observability.ts:2760-2804`;
  `non-crop-insurance.ts:90-124`.

### Evidence-class summary

source-verified 5 findings (EVT-01–EVT-05) + 1 new (NEW-01); runtime-probed 0;
committed-artifact 0; historical 0. Runtime not re-probed.
