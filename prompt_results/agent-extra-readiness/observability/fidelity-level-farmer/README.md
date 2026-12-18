# The fidelity-level farmer

Audit of FarmBench agentic readiness under one narrow systems lens: **full / noisy / delayed / missing views change only what the model sees**. The audit traces the four-level observability taxonomy through the public tool surface, the prompt boundary and the dispatcher read path, then verifies that the underlying state and settlement cannot see it.

- Repo: `/workspace/farmer-bench`
- Prompt: `prompts/extra-prompts/observability/10-fidelity-level-farmer.md`
- Evidence mode: static (docs + source + caller chains). No tests, benchmarks or season simulations were run, per the runner brief; the prompt's fixed-seed probe was replaced with file/symbol-level live-caller chains.
- Design docs read: all non-test `lat.md` docs plus the root `README.md` (per the prompt's scope).

## Verdicts by stage

| # | Stage | Verdict | Findings |
|---|-------|---------|----------|
| 1 | Tool exposure | PASS with defect | FB-11 |
| 2 | View application | PARTIAL | FB-07, FB-12, FB-16 |
| 3 | Full fidelity | PASS | — |
| 4 | Noisy fidelity | PARTIAL | FB-09, FB-10 |
| 5 | Delayed fidelity | FAIL | FB-01, FB-13, FB-14 |
| 6 | Missing fidelity | FAIL | FB-02, FB-03, FB-08, FB-17 |
| 7 | Action and settlement | PASS | — |
| 8 | Evidence and settlement | FAIL | FB-04, FB-05, FB-06, FB-15 |

## Finding counts

Critical 0 · High 4 · Medium 9 · Low 4 (17 total). Full list with fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Documents

1. [01-tool-exposure.md](01-tool-exposure.md) — `get_observation` registration, phase/availability, dispatcher routing, and the unreachable `mode:'delta'` argument.
2. [02-view-application.md](02-view-application.md) — exact rewrites of `applyObservability` and `applyAgentObservability` per level, and their live callers.
3. [03-full-fidelity.md](03-full-fidelity.md) — full fidelity is the identity on both transform paths.
4. [04-noisy-fidelity.md](04-noisy-fidelity.md) — value-only noise, duplicate-field coherence, and delta interaction.
5. [05-delayed-fidelity.md](05-delayed-fidelity.md) — current-day suppression, its bypasses and its blind spots.
6. [06-missing-fidelity.md](06-missing-fidelity.md) — record omission, count reconciliation, stability, and cross-surface consistency.
7. [07-action-and-settlement.md](07-action-and-settlement.md) — proof that the fidelity label never reaches a mutation or settlement path.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — whether any 365-day artifact proves view-only perturbation, and where the label is persisted.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
