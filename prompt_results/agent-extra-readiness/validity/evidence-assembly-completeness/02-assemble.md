# Stage 2 — Assemble

## Contract

`src/farmbench/validity/evidence.ts#buildValidityEvidence` (evidence.ts:48-77) takes a `ValidityEvidenceInput` whose nine fields are all optional and returns a `ValidityEvidence` with only the supplied sections. V1 is emitted only if *both* `committedSeedSetHash` and `models` are present; each other section is emitted only if its input is not `undefined`. The file header (evidence.ts:1-5) states the intent: "missing sections remain absent so the release gate fails closed."

`src/farmbench/validity/gates.ts#evaluateValidityGates` (gates.ts:182-235) pairs each section with `missing()` when `evidence.vN === undefined`; `missing()` returns `pass:false, evidence:'required evidence was not supplied'` (gates.ts:483-485).

## Live-caller chain

- `buildValidityEvidence` — defined at evidence.ts:48; internal callers at evidence.ts:118 and evidence.ts:124 (`collectAutomatedValidityEvidence`); re-exported at `src/farmbench/public/ops-validity.ts:9` → `src/farmbench/public/validity.ts:3` → `src/farmbench/index.ts:16`. No other production caller.
- `evaluateValidityGates` — defined at gates.ts:182; live caller `validityReleaseReport` at gates.ts:241; re-exported through the same public barrel; all other call sites are tests (`tests/unit/validity/validity-gates.test.ts`, `tests/unit/scripts/calibration-report.test.ts`).

## Probe result (script probe, partial input)

Command: `bun scripts/validity-gates.ts --collect --base /tmp/opencode/base-partial.json --pretty` where the base contains only a `"note"` key (no V1–V5/V8).

Observed (probe P1, exit 1):
```
publishable: false
missing   : ["V1","V2","V3","V4","V5","V8"]
V1..V5,V8: false — "required evidence was not supplied"
V6        : true  — passed=27/27; confirmedScoreBreaking=0
V7        : true  — strategies=23; seeds=4; obviousRiskFreeDominant=false
V9        : true  — declaredToolsOnly=true; forbidden=none; secrets=none
```

## Verdict

**Works as intended.** Absent sections stay absent, `evaluateValidityGates` fails them closed, and the specific gate ids surface in `--collect` output. No defect at this stage; the defects are at collection, reporting, and release (stages 3, 5, 7).
