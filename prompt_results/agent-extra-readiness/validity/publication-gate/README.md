# Publication gate (V1-V9/V13) - fresh audit

- Prompt: `prompts/extra-prompts/validity/01-publication-gate-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/publication-gate/`
- Evidence mode: **source-verified only**. Per the re-run rules, no app, dispatcher probe, full test suite or live provider was run; runtime behaviour is marked "not re-probed".

## Verdict

The gate engine itself is real and fail-closed where it matters. `ValidityGateId` enumerates V1-V13, `evaluateValidityGates` always emits V1-V9 and V13 (V10-V12 only when evidence exists), and `validityReleaseReport` publishes only when every emitted result passes. Null verifier results fail V1, V3, V6, V9 and V13 closed on the production path.

The publication *path around* the gates is where the audit fails: the release workflow's `validity:gates --collect` step is structurally unable to pass V1 or V3 (rules-hash and archive verifier inputs are never supplied), and it also fails V6 because engine exploit probes are added to the evidence but not to the verifier. The strict publication profile and the V12 profile-parity verifier have no live caller, and `farmbench publish` never emits an artifact even when it approves one.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 3 |
| Medium | 5 |
| Low | 5 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Gate inventory, what an agent can discover, verifier requirements |
| [02-evidence-assembly.md](02-evidence-assembly.md) | 2 | How evidence is built/loaded; what a seeded season produces |
| [03-verifier-wiring.md](03-verifier-wiring.md) | 3 | Production verifier construction and injection |
| [04-gate-evaluation.md](04-gate-evaluation.md) | 4 | Per-gate evaluation over all V1-V13 ids |
| [05-fail-closed-probe.md](05-fail-closed-probe.md) | 5 | Null/missing verifier and partial-evidence behaviour |
| [06-release-report.md](06-release-report.md) | 6 | Aggregate report and publication denial |
| [07-publication-attempt.md](07-publication-attempt.md) | 7 | `farmbench validity` / `farmbench publish` through the public CLI |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Fixed-seed 365-day evidence and whether the gate is cosmetic |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact file/symbol fixes |

## Technical vs economic result

- Technical: the gates and verifiers are implemented and consumed by live callers, but the release collection path cannot satisfy its own mandatory gates, and several published seams are dead or advisory-only.
- Economic: this is benchmark-instrument machinery, not farm economics. No 365-day gameplay or profitability claim is made because runtime was not re-probed.
