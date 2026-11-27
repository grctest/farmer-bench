# No-op / subsistence control farmer — testing readiness

Persona: an agent that performs no farming actions, only `end_phase`, `end_day`, `reflect` and sleep, for 1,460 ticks. Seed `1`, provider-free. This establishes the score floor and verifies that Night settlement still runs.

Docs consulted: `lat.md/simulation.md#Phase clock`, `#Tick ordering`, `#Determinism`, `lat.md/finance-night.md`, `lat.md/finance.md`, `lat.md/machinery-labor.md`, `lat.md/scoring.md`, `lat.md/runner-scripts.md`, `lat.md/validity.md`, `lat.md/tools.md`, plus all other non-test `lat.md/*.md` (headings pass) and `README.md`.

Evidence labels: **S** source-verified, **R** runtime-probed on a byte-copy of the tree (seed 1, no provider), **STALE** earlier audit claim contradicted by current source.

Area documents: `phase-clock.md`, `tick-order.md`, `night-settlement.md`, `upkeep-debt.md`, `bankruptcy.md`, `score-floor.md`, `persistence.md`; ranked findings in `findings-and-fixes.md`; probe log in `verification.md`.

Verdict: the control is reproducible and honestly negative; the strongest live gaps are the validation cadence (Night-only by default), the fact that the no-op CLI path skips persistence, and conditional Night passes being invisible in the observation. The committed baseline has been regenerated, so the earlier "comparability broken" finding is stale.
