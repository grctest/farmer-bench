# Invariant-violation probe — testing readiness

Role: fail-fast tester. Push state toward impossible configurations with legal-looking shapes and confirm the hub gate attributes each rejection to one subsystem; silent acceptance is a finding. Seed `1`, provider-free.

Docs consulted: `lat.md/simulation.md#Farm state and invariants`, `lat.md/invariants.md#Invariant hub`, `lat.md/state-seams.md`, `lat.md/state-model.md`, `lat.md/finance.md#Ledger`, `lat.md/scheduler.md#Work orders`, `lat.md/machinery-labor.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`, `lat.md/error-model.md`, plus other non-test `lat.md/*.md` (headings pass) and `README.md`.

Evidence labels: **S** source-verified; **R** runtime-probed on a source copy with seed 1; **STALE** earlier claim now contradicted by current code.

Area docs: `hub-gate.md`, `foundation.md`, `scheduler.md`, `ledger.md`, `livestock-environment.md`, `domains.md`, `recovery.md`; ranking in `findings-and-fixes.md`; probe log in `verification.md`.

Verdict: several documented guards are real (hub shape/cash/ledger, coverage helper, org tool path, domain presence at run creation), but the hub still skips coverage/operation vocabulary, RLE fallbacks are not recorded by production callers, and the documented "every tick/snapshot" cadence is not literal.
