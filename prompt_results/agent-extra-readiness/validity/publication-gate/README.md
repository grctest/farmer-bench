# Prompt: The publication-gate farmer

Audit of `prompts/extra-prompts/validity/01-publication-gate-farmer.md` against the current tree on 2026-12-29. This pass re-derives the whole report and adds fixed-seed runtime probes (seed `1`).

## Verdict

**Live and fail-closed, but not reachable through the shipped release loop.**

- The V1–V13 gate set is complete and every gate is evaluated. Missing or null verifier results fail closed in `evaluateValidityGates` (runtime-probed).
- `farmbench publish` denies publication (exit 1, `allowed: false`) when verifiers are absent (runtime-probed).
- However, the release loop cannot reach a publishable verdict: the `calibration-report` release step passes `--report-only --evidence-out`, a combination the script rejects; the `validity-gates --collect` step never wires a V10 verifier; and `farmbench season` omits the harness/attempt inputs that V1, V11 and V13 need.
- V8 is permanently red in the current tree (three open `CALIBRATION_ACCEPTANCE_BLOCKERS`), so no release can become publishable without operator data.
- `--profile default` is inert: strictness is already folded into `validityReleaseReport().publishable`.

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

