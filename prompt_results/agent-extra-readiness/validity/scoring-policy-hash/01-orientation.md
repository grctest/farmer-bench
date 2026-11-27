# Stage 1 — Orientation

Does the agent see the policy hash, version and haircuts that define scoring identity?

**What works [S].** `lat.md/provenance-integrity.md#Canonical hashing:13-15` states that `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` pins scoring policy and covers `farmbench-scoring-v3`, both haircut tables, the outcome→basis rule and quality constants. `lat.md/scoring.md#NAV and outcomes:9-13` names `scoreFarmRun`, `computeNav`, `forcedLiquidationNav` and `FORCED_LIQUIDATION_HAIRCUTS`. `lat.md/validity.md#Independent verifiers:43-47` says gates recompute evidence rather than trusting supplied booleans.

**What is broken [S].** None of these identifiers appear in the agent's in-season view: `src/farmbench/engine/observe.ts#buildObservation` has no scoring-hash or policy field (grep: zero hits), and `src/farmbench/tools/input-schema-fallbacks.ts` has none either. The constants are reachable only through direct module imports or the generated `src/farmbench/public/ops-validity.ts` surface, which is not a tool. An agent cannot see which scoring policy it is being graded under.

**Fix.** Add `scoringPolicyHash` and `scoringPolicyVersion` to `buildObservation` (or a `get_scoring_policy` read tool) so the sealed identity is visible before a run is published.
