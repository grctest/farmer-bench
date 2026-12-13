# Baseline recompute - fresh audit

- Prompt: `prompts/extra-prompts/validity/06-baseline-recompute-farmer.md`
- Output: `prompt_results/agent-extra-readiness/validity/baseline-recompute/`
- Evidence mode: **source-verified only**. Per the re-run rules no app, dispatcher probe, full suite or live provider was run; runtime behaviour is "not re-probed".

## Verdict

The strict gate does what the lens asks: `evaluateRecomputedBaselineReleaseGate` re-runs every operator baseline from its committed seed and driver, compares the recomputed NAV/finalHash/outcome with the supplied row, recomputes the survivalist heuristic NAV (1-cent tolerance) and applies beatability to the *measured* NAV. A fabricated baseline row is not trusted.

Two problems undercut it. First, the committed evidence itself cannot pass: `COMMITTED_BASELINE_GATE_INPUT` publishes a survivalist NAV of 15,075,711c, below the cash-out baseline of 17,243,161c, so the beatability rule fails by arithmetic even before any drift. Second, the baselines gate is not part of V1-V13 or the `farmbench validity/publish` path - it runs only under the optional `--baseline` flag of `scripts/validity-gates.ts`, so omitting the flag skips it entirely.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 2 |
| Low | 2 |

## Documents

| Document | Prompt stage | Purpose |
|---|---|---|
| [01-orientation.md](01-orientation.md) | 1 | Which committed seed defines each baseline |
| [02-input-parse.md](02-input-parse.md) | 2 | Supplied NAV/hash as claims |
| [03-committed-seed-rerun.md](03-committed-seed-rerun.md) | 3 | Rerun reproducibility and the stale constant |
| [04-hash-check.md](04-hash-check.md) | 4 | finalHash comparison |
| [05-nav-check.md](05-nav-check.md) | 5 | NAV comparison and the beatability arithmetic |
| [06-trust-probe.md](06-trust-probe.md) | 6 | Fabricated favorable NAV/hash |
| [07-release-decision.md](07-release-decision.md) | 7 | Recomputed-baseline release gate wiring |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 8 | Fixed-seed year: recomputed or supplied |
| [findings-and-fixes.md](findings-and-fixes.md) | - | Severity-ranked findings with exact fixes |

## Technical vs economic result

- Technical: recomputation is implemented and fail-closed, but the committed baseline constant is inconsistent with its own gate and the gate is optional/outside publication.
- Economic: benchmark-instrument machinery, not farm economics; no 365-day gameplay claim is made because runtime was not re-probed.
