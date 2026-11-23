# Stage 8 — Evidence and settlement

A fixed `--seed 1` year produces the evidence needed to *prove* neutrality (hashes, NAV, system sets, rasters) when an external probe compares two runs, but the shipped CLI result exposes only one hash, and no publication or metamorphic check requires the comparison.

## What the year settles

- 1460 ticks (365 days × 4 phases) complete in both arms via the public dispatcher (`end_phase`/`end_day`); `lat.md/simulation.md#Phase clock` and `lat.md/runner-scripts.md#Scripted farm driver` describe this cadence.
- Terminal evidence: implicit hash `718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3`, explicit hash `1d73c3fa0f60d33b47bcb25e503415a24a4bd3276b0fed27987977829c29fd5b`, NAV `21175513` for both. The A/B probe had to run two separate farms and diff the snapshots itself.
- "Settlement" here is cash/ledger closure, not flag reconciliation: the same finance system runs in both arms, and `scoreFarmRun` reports the same `profitCents: -5410487`. No step reconciles the two state identities or records that the only difference was provenance.

## Missing evidence machinery

- The run result (`dispatcher-scripted.ts:25-32`) contains `finalHash` but not `rulesetId`/`spatial`, so an archived run cannot answer "was this the explicit-standard arm?" without its invocation arguments. `lat.md/provenance-integrity.md#Cross-linking` promises rules/settings bound to one result; the standard/spatial selection is only partially bound.
- `METAMORPHIC_RELATIONS` and `REQUIRED_METAMORPHIC_IDS` in `src/farmbench/validity/metamorphic.ts:169-249,252-266` enumerate agronomic relations (GDD warming, feed monotonicity, round-trip, drainage, frost, etc.) but no `standard-flags-hash-neutral` relation. `lat.md/validity.md#Exploits, metamorphic, and counterfactual` therefore overstates coverage for this contract.
- The only written record of the seam is prose in `lat.md/testing-readiness.md#Stress horizons and comparability`; no gate fails on it.

## What works / what is broken

- Works: the simulator is deterministic enough that an external A/B probe reliably reproduces the drift on every run, and `stateHash` is sensitive enough to catch it. Evidence quality is high once someone looks.
- Broken: the benchmark does not automatically collect or enforce that evidence, so a cosmetic flag can silently change run identity while every published money number stays equal. The mechanic is observable but not self-checking — the definition of an advisory seam.
- Fix: (1) add a `standard-flags-hash-neutral` metamorphic relation that calls `createRun({seed:'1'})` and `createRun({seed:'1', rulesetId:'standard', spatial:STANDARD_SPATIAL, livestockDetail:'herd'})`, asserts equal opening hash and equal hash after 1460 ticks, and registers it in `REQUIRED_METAMORPHIC_IDS`; (2) add the ruleset/spatial fingerprint and both hashes to the run result and score card (Stages 4 and 7); (3) regenerate the `--seed 1` baseline only after the Stage 4 fix lands, so the golden `718082a3…` is replaced by a single canonical standard hash.
