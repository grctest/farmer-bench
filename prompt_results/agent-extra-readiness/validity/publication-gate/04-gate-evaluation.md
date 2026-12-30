# 04 — Gate evaluation

## Question

Trace evaluation over all V1–V9 gate ids; is every id exercised, not just a subset?

## Enumeration

- `GATE_IDS` = `V1`…`V13` ([gate-ids.ts:4](/workspace/farmer-bench/src/farmbench/validity/gate-ids.ts:4)); `ValidityGateId` is derived from that tuple.
- `GATE_NAMES` covers all 13 ids ([gates.ts:361](/workspace/farmer-bench/src/farmbench/validity/gates.ts:361)).
- `MANDATORY_GATE_IDS` = all except V10–V12 ([gates.ts:378](/workspace/farmer-bench/src/farmbench/validity/gates.ts:378)).

## Evaluation

`evaluateValidityGates` ([gates.ts:566](/workspace/farmer-bench/src/farmbench/validity/gates.ts:566)) always emits V1–V9 and V13; V10, V11 and V12 are emitted only when their evidence sections are present.

Runtime probe `bun /tmp/pubgate/probe-all-ids.ts` passed all 13 sections and observed exactly 13 results:

```json
{"ids":["V1","V2","V3","V4","V5","V6","V7","V8","V9","V13","V10","V11","V12"],"count":13,"allFail":true}
```

Live callers of `evaluateValidityGates`:

- `validityReleaseReport` ([gates.ts:702](/workspace/farmer-bench/src/farmbench/validity/gates.ts:702)) — used by `evaluatePublicationGate`, `season/cli.ts`, and `scripts/validity-gates.ts`.
- `validityEvidenceComplete` ([evidence.ts:430](/workspace/farmer-bench/src/farmbench/validity/evidence.ts:430)) and `missingEvidenceSections` ([evidence.ts:446](/workspace/farmer-bench/src/farmbench/validity/evidence.ts:446)).
- Exported through `src/farmbench/public/ops-validity.ts` ([ops-validity.ts:88](/workspace/farmer-bench/src/farmbench/public/ops-validity.ts:88)).

## V8 is structurally red today

`evaluateCalibration` ([gates.ts:1172](/workspace/farmer-bench/src/farmbench/validity/gates.ts:1172)) fails whenever a metric is out of band and not covered by a dated accept waiver, and also when its band is in `CALIBRATION_ACCEPTANCE_BLOCKERS` ([calibration.ts:317](/workspace/farmer-bench/src/farmbench/validity/calibration.ts:317)).

Running the real calibration report (`bun run calibration:report -- --evidence-out /tmp/pubgate/cal8.json`, exit 1) produced 90 metrics with:
- `market-analyst-accuracy`: `missing-observation`, `withinBand:false`
- `market-analyst-bias`: `missing-observation`, `withinBand:false`
- `waterlogging-onset`: `documented`, `withinBand:false`

So V8 cannot pass on the current tree; every publication verdict will be denied at V8 until operator data or dated waivers exist. This is documented as an intentional red verdict, but it means the gate loop can never be exercised to a real green publish.

## `--profile default` is inert

- `validityReleaseReport` computes `publishable: results.every(pass) && isStrictReleaseProfile(passedIds)` ([gates.ts:702](/workspace/farmer-bench/src/farmbench/validity/gates.ts:702), with `isStrictReleaseProfile` at [gates.ts:384](/workspace/farmer-bench/src/farmbench/validity/gates.ts:384)).
- `evaluatePublicationGate` computes `strictProfileFailed = profile === 'strict' && !strictGatesSatisfied` ([publish-gate.ts:131](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:131)) and only reaches that branch in `reason` after `report.publishable` is already true ([publish-gate.ts:216](/workspace/farmer-bench/src/farmbench/validity/publish-gate.ts:216)).

Since `report.publishable === true` already implies all 13 gate ids passed, `strictProfileFailed` can never change `allowed`. `farmbench validity/publish --profile default` is therefore not a relaxed profile despite `lat.md/validity.md` "Default and strict publication profiles".

## Fixes

- Remove the dead `profile` branch or move `isStrictReleaseProfile` out of `validityReleaseReport` into `evaluatePublicationGate` so the two profiles differ. Update the doc to match.
- Surface V8 blocker status in the publish CLI reason (it already returns `calibrationBlockers`); the reason string currently only says "gates failed: ...,V8".

## Status

- Evidence class: `source-verified` + `runtime-probed` (13/13 ids; real calibration report)
- Outcome: all ids exercised; V8 permanently blocked; profile flag inert

