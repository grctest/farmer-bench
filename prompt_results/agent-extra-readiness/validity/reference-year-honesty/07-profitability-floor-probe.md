# 07 — Profitability-floor probe: no floor, policy-only flag

The prompt asks to confirm the 1-cent published floor polices the `profitable` flag only (no minimum-profit rejection), and that publication is a script rather than a public tool.

## Source trace (`source-verified`)

- `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/reference-year-common.ts:18`).
- `profitabilityFloorProblems` (`scripts/reference-year-common.ts:191`) is bidirectional:
  - `profitable === true` with `profitCents < 1` → problem `claims profitable but ... below published floor`;
  - `profitable === false` with `profitCents >= 1` → problem `underreports profitability`.
  It never rejects a negative profit or requires a positive one.
- `scripts/check-reference-year.ts:164-168` runs that helper over the **recomputed** attempts.
- `src/farmbench/engine/scoring.ts:1470` computes `profitable: profitCents > 0`.
- `src/farmbench/validity/reference-artifact.ts#referencePolicyEvidenceFromArtifact` requires `attempt['profitable'] === profit > 0` and `terminal - opening === profit`, and applies no profit floor.
- `src/farmbench/validity/reference-sample.ts#resolveReferenceSampleGate` names its pass reason "no profitability floor is applied".

## Observation: the floor helper is dead in the check

Because `scripts/check-reference-year.ts` passes **recomputed** attempts to `profitabilityFloorProblems`, and the scoring rule already makes `profitable === (profitCents > 0)` for integer cents, the helper's two conditions are tautologically false. It can never add a problem. The honest check that actually catches a dishonest published flag is the separate `recorded['profitable'] !== attempt.profitable` comparison (line 194).

## Runtime probe (`probes/probe-profitability-floor.seed1.ts`)

| Case | profitCents | profitable | floor problems |
|---|---|---|---|
| committed seed 1 | -23045970 | false | none |
| committed seed 2 | -27508202 | false | none |
| committed seed 3 | -16597981 | false | none |
| negative unprofitable | -23045970 | false | none |
| zero unprofitable | 0 | false | none |
| honest profitable | 1 | true | none |
| dishonest profitable at 0 | 0 | true | `claims profitable but profitCents 0 is below published floor 1` |
| dishonest unprofitable at 1 | 1 | false | `underreports profitability (profitCents 1)` |

All three committed seeds are unprofitable and `profitabilityFloorProblems` reports no problems, confirming there is **no minimum-profit rejection**.

## Publication is a script, not a tool

Probe `probes/probe-wiring.seed1.ts` shows:

- `RELEASE_COMMANDS` contains `validity-publish` (`bun run farmbench -- publish …`) and `reference-check` (`bun run reference:check`), both CLI steps of `scripts/release.ts#runReleaseWorkflow`.
- `exportToolSchemas()` contains only one validity tool, read-only `get_validity_status`; `publish` is not exposed (`publishToolExposed: false`).

## Findings

- **F2 (medium):** the 1-cent floor helper never fires when applied to recomputed attempts; the documented "floor polices the flag" mechanism is dead code. Either apply it to the recorded attempts (`profitabilityFloorProblems(recorded, floor)`) or delete it and document that the drift comparison is the enforcement.
- **F5 (low):** `lat.md/validity-evidence.md#Baselines` describes the floor as making a published flag fail closed; in code the enforcement is the field-by-field `profitable` comparison, not the helper. Documentation and implementation should agree.

