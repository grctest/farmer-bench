# Prompt: The publication-gate farmer

Audit of `prompts/extra-prompts/validity/01-publication-gate-farmer.md` against the current tree on 2026-12-29. This pass re-derives the whole report and adds fixed-seed runtime probes (seed `1`).

## Verdict

**Live, fail-closed, and reachable through the shipped release loop (2027-01-01 implementation pass).**

- The V1–V13 gate set is complete and every gate is evaluated. Missing or null verifier results fail closed in `evaluateValidityGates` (runtime-probed); the evaluator now requires its verifier map (no silent `{}` default).
- `farmbench publish` denies publication (exit 1, `allowed: false`) when verifiers are absent (runtime-probed).
- The release loop now reaches the gate: the `calibration-report` step writes its V8 artifact (`--evidence-only --evidence-out`), the `validity-gates --collect` step carries `--board`/`--attempts` and recomputes V10 through `createProductionVerifiers`, and `farmbench season` passes its sealed attempts plus `collectHarnessEvidence: true` so V1/V11/V13 resolve.
- The agent-facing `get_validity_status` now publishes which gates need an independent verifier and which evidence section each consumes.
- V8 is still a documented red verdict (three open `CALIBRATION_ACCEPTANCE_BLOCKERS`), and the publish reason now names those blocker bands. That is an operator-data condition, not a code defect: the gate itself can pass on an all-in-band fixture (tested).
- `--profile default` and `--profile strict` are now distinct: `validityReleaseReport` applies the profile to the required gate set and performance evidence.

### Implementation pass (2027-01-01)

All original findings F1–F8 are implemented and verified; see the
"Implementation status" section in [findings-and-fixes.md](findings-and-fixes.md) and
the command log in [verification.md](verification.md).

| Check | Audit result | After implementation |
|---|---|---|
| Release loop reaches publication | no — calibration step throws; collect cannot pass V10 | yes — calibration step uses `--evidence-only`; collect accepts `--board`/`--attempts` and recomputes V10 |
| `validity-gates --collect` can pass V10 | no | yes — `verifyRankedAttemptCount` is built by `createProductionVerifiers` |
| `farmbench season` resolves V1/V11/V13 | no | yes — season passes sealed attempts and `collectHarnessEvidence: true` |
| `--profile default` | inert | distinct mandatory-gate profile |
| Orientation exposes verifier requirements | no | yes — `get_validity_status` publishes `verifierRequirements` / `requiredEvidence` |
| Docs enumerate verifier-backed gates | partial | yes — `lat.md/validity.md` names V1,V3,V5,V6,V7,V9,V10,V11,V12,V13 |
| `evaluateValidityGates` verifier default | `{}` | required argument |
| V8 blockers named in publish reason | no | yes — `(V8 blockers: ...)` appended when V8 fails |

## Evidence summary

| Check | Result | Class |
|---|---|---|
| Gate id enumeration complete (V1–V13) | yes — `GATE_IDS` has 13 ids | `source-verified` |
| Every id exercised | yes — 13/13 results emitted with full evidence | `runtime-probed` |
| Null/missing verifier fails closed | yes — V1/V3/V5/V6/V7/V9/V13 fail | `runtime-probed` |
| Publication denied on missing verifiers | yes — `publish` exit 1, `allowed:false` | `runtime-probed` |
| Release loop reaches publication | no — calibration step throws; collect cannot pass V10 | `source-verified` + `runtime-probed` |
| `--seed 1` season produces gate artifacts | partial — archives/outcomes/exploits/dominance only | `source-verified` |
| Full 365-day seed-1 season in-session | not completed within wall-clock budget | `runtime-probed` (timeout) |
| Orientation exposes verifier requirements | no — `get_validity_status` lists ids only | `runtime-probed` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-evidence-assembly.md](02-evidence-assembly.md)
- [03-verifier-wiring.md](03-verifier-wiring.md)
- [04-gate-evaluation.md](04-gate-evaluation.md)
- [05-fail-closed-probe.md](05-fail-closed-probe.md)
- [06-release-report.md](06-release-report.md)
- [07-publication-attempt.md](07-publication-attempt.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes: `source-verified` (file/symbol + live caller traced) and `runtime-probed` (fixed-seed dispatcher probe output recorded in the stage files).
- `--seed 1` probes ran through `createRun({seed:'1'})` / `createSession` / `invokeTool` (the public dispatcher tool surface) and through the `farmbench publish` / `farmbench validity` CLI.
- Probe scripts and raw outputs were written under `/tmp/pubgate/` only; no `src/`, tests, catalogs, config or `lat.md/` files were modified.

