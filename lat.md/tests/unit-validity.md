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

Verifies engine-executed exploit sweeps: kiter cannot borrow past the operating line through real tools; terminal liquidation cannot beat holding on a live run.

Covers [[tests/unit/validity/engine-executed-exploits.test.ts]] with 2 tests.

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

## validity gates

Verifies validity gates: V1: scripted runs complete without engine errors across seeds; V1: models under different run knobs do not share a leaderboard.

Covers [[tests/unit/validity/validity-gates.test.ts]] with 3 tests.

## release verifiers

Verifies release verifiers: publication fails closed when verifiers do not publish passing recomputation results, so evidence is recomputed rather than trusted.

Covers [[tests/unit/validity/release-verifiers.test.ts]].
