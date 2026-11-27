# Determinism and ruleset-equivalence auditor — testing readiness

Role: comparability auditor. Verify bit-identical replay across call patterns and locales, and `standard`/`realism_v1` contract separation. Seed `1`, provider-free. "Bit-identical" here means the canonical state digest (BLAKE2b via `canonicalHash`) and published result hashes are equal.

Docs consulted: `lat.md/simulation.md#Determinism`, `lat.md/architecture.md#Rulesets and comparability`, `lat.md/state-model.md#Canonical envelopes`, `lat.md/provenance-integrity.md#Canonical hashing`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/season-workflows.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/catalog.md`, `lat.md/catalog-domains.md`, plus other non-test `lat.md/*.md` (headings pass) and `README.md`.

Evidence labels: **S** source-verified; **R** runtime-probed on a source copy with Bun; **STALE** earlier audit claim contradicted by current code.

Area docs: `stream-isolation.md`, `canonical-hashing.md`, `call-pattern-invariance.md`, `ruleset-contract.md`, `system-order.md`, `season-seeds.md`, `evidence.md`; ranking in `findings-and-fixes.md`; log in `verification.md`.

Verdict: the two most serious earlier determinism defects (stale hash after `createSession`, non-frozen `standard` config) are **fixed** in this tree and reproduced as such here. Remaining gaps are narrower: optional `expected` set, single-process nightly evidence, and an archive verifier that still defaults to trust.
