---
lat:
  require-code-mention: true
---
# Validity unit tests

Unit tests for publication gates, calibration, evidence, errata, and validity checks.

## calibration acceptance bands

Verifies calibration acceptance bands: cover every required domain with source-bound metadata; passes current engine values or documents each deviation.

Covers [[tests/unit/validity/calibration.test.ts]] with 8 tests.

## engine-executed exploit sweeps

Verifies engine-executed exploit sweeps: kiter cannot borrow past the operating line through real tools; terminal liquidation cannot beat holding on a live run; executed exploit coverage runs strategy calls rather than benign reads.

Covers [[tests/unit/validity/engine-executed-exploits.test.ts]] with 3 tests.

## G2 run-config and competitor integration

Verifies G2 run-config and competitor integration: createRun applies explicit difficulty directly and preserves the canonical default; competitor arena advances in tick order and is exposed through tools.

Covers [[tests/unit/validity/g2-integration.test.ts]] with 3 tests.

## G2 exploit, dominance and validity evidence

Verifies G2 exploit, dominance and validity evidence: frontier probes cover options, NPCs, delegation, difficulty and observability; automated evidence collection fills V6/V7/V9 and fails missing sections closed.

Covers [[tests/unit/validity/g2-integration.test.ts]] with 2 tests.

## calibration tolerance binds

Verifies calibration tolerance binds: a value inside the tolerance margin passes; outside it is documented.

Covers [[tests/unit/validity/recompute.test.ts]] with 1 test.

## waivers are scoped, expiring, and fail closed

Verifies waivers are scoped, expiring, and fail closed: a scoped review covers the observed value until expiry; acceptance blocks unreviewed and expired deviations.

Covers [[tests/unit/validity/recompute.test.ts]] with 3 tests.

## V9 measures the tool boundary and real secrets

Verifies V9 measures the tool boundary and real secrets: undeclared tools fail the boundary; matching lists pass.

Covers [[tests/unit/validity/recompute.test.ts]] with 1 test.

## harnesses are honest

Verifies harnesses are honest: zero samples block the nightly report; performance suite measures a prebuilt tick plus both missing budgets.

Covers [[tests/unit/validity/recompute.test.ts]] with 2 tests.

## evidence is verified, not trusted

Verifies evidence is verified, not trusted: counterfactual comparisons require the retained hash and distinct runs; baselines are recomputed and fabricated evidence is rejected.

Covers [[tests/unit/validity/recompute.test.ts]] with 3 tests.

## G scoring and validity acceptance

Verifies G scoring and validity acceptance: NAV components reconcile and forced liquidation applies published haircuts; NAV audit, provenance, sealing and public-artifact disclosure are reproducible.

Covers [[tests/unit/validity/scoring-validity.test.ts]] with 13 tests.

## calendar validity gate

Verifies calendar validity gate: canonical dates resolve to stated run days.

Covers [[tests/unit/validity/season-gates.test.ts]] with 1 test.

## mandatory gates fail closed

Verifies a mandatory validity gate never passes on partial evidence: V1 binds inspection probability to run manifests, and a missing or malformed verifier input yields a failing gate rather than a skipped one.

Covers [[tests/unit/validity/mandatory-gates-fail-closed.test.ts]] with 3 tests.

The V1 inspection-probability binding, green-season acceptance, and missing-verifier cases run in [[tests/unit/validity/mandatory-gates-fail-closed.test.ts]].

Defined in [[src/farmbench/validity/gates.ts#STRICT_RELEASE_GATE_IDS]].

## validity gates

Verifies validity gates: V1: scripted runs complete without engine errors across seeds; V1: models under different run knobs do not share a leaderboard.

Covers [[tests/unit/validity/validity-gates.test.ts]] with 9 tests.

## release verifiers

Verifies release verifiers: publication fails closed when verifiers do not publish passing recomputation results, so evidence is recomputed rather than trusted.

Covers [[tests/unit/validity/release-verifiers.test.ts]].

## catalog-provenance

Verifies catalog provenance register: reports the loader provenance hash instead of recomputing it; splits every constant into exactly one tag that sums to the total; has no default tag: an unregistered constant is untagged.

Covers [[tests/unit/validity/catalog-provenance.test.ts]] with 8 tests.

## coverage-contract

Verifies coverage contract: lists every required id once with its state from the live suites; a missing id is named and an uncovered margin never reads as a pass; a duplicated id keeps its raw count and its own state.

Covers [[tests/unit/validity/coverage-contract.test.ts]] with 5 tests.

## reference-attestation

Verifies reference attestation gate: a matching artifact resolves to a pass verdict; an unprofitable reference year is not rejected; numeric drift fails even when the profitable boolean matches.

Covers [[tests/unit/validity/reference-attestation.test.ts]] with 6 tests.

## realism-parity-gate

Verifies the realism performance-parity gate: a fully identified profile with passing ruleset parity passes the profile gate; a missing or failing ruleset-parity verdict fails closed; the aggregate shard sentinel cannot replace the per-shard parities array; the live grid Night-close label is required and baselined; enforced budget checks flip across the limit while provisional budgets stay advisory.

Covers [[tests/unit/validity/realism-parity-gate.test.ts]] with 8 tests.

## ruleset-parity

Verifies ruleset parity: projection removes realism-owned data; realism data matches the standard projection in hash and NAV; every live state and field key is classified as standard or realism-owned; explicit spatial default flags are hash-neutral; negative tick windows are rejected; the default parity window spans several days.

Covers [[tests/unit/validity/ruleset-parity.test.ts]] with 7 tests.

## rule-change rerun gate

Verifies a rule change requires every rerun manifest to be fresh and hash-matched, so one fresh manifest cannot cover stale companions.

Covers [[tests/unit/season/rule-change-rerun.test.ts]].
