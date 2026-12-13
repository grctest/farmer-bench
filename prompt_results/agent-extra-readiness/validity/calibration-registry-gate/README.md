# Calibration registry gate - fresh audit

- Prompt: `prompts/extra-prompts/validity/05-calibration-registry-gate-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/calibration-registry-gate/`
- Evidence mode: **source-verified only**. Per the re-run rules no app, dispatcher probe, full suite or live provider was run; runtime behaviour is "not re-probed".

## Verdict

`buildCalibrationRelease` does combine the two release paths: `ok` is the AND of the registry gate (`calibrationReleaseGate`), the band-acceptance gate (`calibrationAcceptanceGate`) and the coverage/provisional checks. So inside that one script a conflicting artifact cannot make the report green.

The agreement does not extend to the publication decision. The V8 gate in `evaluateValidityGates` consumes only the band-side metrics (`withinBand`, `waived`) and never the registry verdict, so `farmbench validity <evidence.json>` can approve a season the registry gate would block. On top of that, the two paths use two unrelated band definitions, registry metadata gaps are counted but never block, and `--report-only` plus `--evidence-out` can emit V8 evidence from a blocked report with exit code 0.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 2 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Both release paths and their inputs |
| [02-claim-inventory.md](02-claim-inventory.md) | 2 | Registry claims collected from catalogs and source register |
| [03-registry-report.md](03-registry-report.md) | 3 | Registry release verdict |
| [04-band-report.md](04-band-report.md) | 4 | Independent band-acceptance verdict |
| [05-agreement-check.md](05-agreement-check.md) | 5 | Where the verdicts are combined and where they are not |
| [06-skip-probe.md](06-skip-probe.md) | 6 | Omitting one artifact while the other path proceeds |
| [07-release-attempt.md](07-release-attempt.md) | 7 | `buildCalibrationRelease` under conflict |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Fixed-seed year: agreement observable or advisory |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact fixes |

## Technical vs economic result

- Technical: both paths exist and are ANDed in the script, but the publication gate only sees one of them.
- Economic: benchmark-instrument machinery, not farm economics; no 365-day gameplay claim is made because runtime was not re-probed.
