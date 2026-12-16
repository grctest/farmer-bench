# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that paid fidelity/timeliness landed, or is the mechanic cosmetic?

## What works

- Every input is deterministic: subscription records carry catalog multipliers, `advisedLagDays` and `advisedVisitCostCents` are pure functions of persisted records and the clock, and the delivered signal retains the request-day fidelity. An A/B is fully reproducible in principle.
- `get_subscriptions` publishes the per-source fidelity multipliers, so a reviewer can recompute what a read should receive.

## What is broken or missing

- No committed artifact or lens prices subscriptions: the 120-lens reference set has no subscription seam (committed-artifact, `lat.md/scoring.md#NAV and counterfactual evidence`). The "paid fidelity landed" claim is code-argued, not measured.
- No full-year A/B was run here; the rules allow at most one targeted test and the pure functions above made none indispensable.

## Evidence

- Source-verified determinism. Committed-artifact: lens registry.
