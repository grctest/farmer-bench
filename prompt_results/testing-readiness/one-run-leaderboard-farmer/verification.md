# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. **Runtime not re-probed:** no provider, test suite, check chain
or `lat` CLI was run.

## What was verified

- V10 floor is 5 (`rankability.ts:9`) and `evaluateRankedSample` fails below it
  (`gates.ts:570-581`).
- The CLI board count is the smallest `runCount` via `Math.min`
  (`publish-gate.ts:163-187`), and a missing board defaults to 0
  (`publish-gate.ts:158`).
- All-null knobs fail V1 via `knobsPresent` (`gates.ts:688-699,728-736`).
- Missing verifiers fail V1's commitment/rules/scoring checks
  (`gates.ts:681-721`).
- `evaluatePublicationGate` requires gates, verifiers and evidence completeness
  and names failing gates in `reason` (`publish-gate.ts:76-92`).
- `capabilityEnforcementReport` fails closed without declared/exposed tool lists
  (`capabilities.ts:328-343`).
- V10 is conditional in `evaluateValidityGates` and absent from
  `MANDATORY_GATE_IDS` (`gates.ts:287-298,534-536`).

## What was not verified

- No actual board/evidence file was run through the CLI.
- The downstream consumers of `validityReleaseReport` (other than
  `publish-gate.ts`) were not exhaustively traced, so the practical reach of
  F48-1 is bounded by source inspection, not by an executed exploit.

## rg queries used

- `rankedAttemptCount|v10:` across `src/farmbench`.
- `export function evaluateValidityGates|validityReleaseReport|isSmallRankedSample|isRankable|capabilityEnforcementReport|validityEvidenceComplete`.
- `function evaluateFairness|function missing|function gate|MANDATORY_GATE_IDS|function evaluateRankedSample` in `gates.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 3 findings; 5 stages |
| committed-artifact | design docs |
| runtime-probed | 0 |
| historical | 0 |

## Verdict

Fully functional on the production publication path; 1 Medium and 2 Low
hardening findings in the raw gate API and docs.

## Enhancement pass

Re-read `src/farmbench/validity/{gates,publish-gate,evidence}.ts`,
`src/farmbench/cli/commands/leaderboard.ts` and `lat.md/validity-evidence.md`.

- Re-verified: F48-1 (`gates.ts:534-536`, `:559-568`, `:287-298`;
  `evidence.ts:154-156`), F48-2 (`gates.ts:722-727`).
- Corrected: F48-3 - `lat.md/validity-evidence.md:71` already says "every
  mandatory gate id", matching `evidence.ts:374-383`; only the section summary
  at `:69` is broader.
- New: NEW-01 (`publish-gate.ts:172-187` and `leaderboard.ts:18-44` drop
  entries without a valid `runCount`); NEW-02 (`publish-gate.ts:149-161`
  falls back to the evidence file's `rankedAttemptCount` when `--board` is
  absent, contradicting its own fail-closed comment; evidence path
  `evidence.ts:253-296`, `:325-327`).
- Fix assessments: F48-1 Needs improvement (a global mandatory-set change
  would regress non-ranked evidence paths); F48-2 valid if scoped to the
  release profile.
- Not re-verified: no board/evidence file executed; V10 downstream consumers
  beyond `publish-gate.ts` and `evidence.ts` not traced.

Queries used this pass: `rankedAttemptCount`, `runCount`,
`MANDATORY_GATE_IDS`, `validityEvidenceComplete`, `stanceSeparability`,
`readRankedAttemptCount`, `warnSmallBoard`.

Evidence classes: source-verified for all findings; runtime-probed 0;
committed-artifact only the lat.md design docs; historical 0.
