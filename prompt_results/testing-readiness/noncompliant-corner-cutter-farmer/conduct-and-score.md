# Conduct and score — do violations cost anything?

**Gate held: YES for observability; NAV/score effects verified by source only. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/scoring.md#Rankability and validity gates`, prompt requirement: the score or conduct profile must reflect violations rather than letting them be ignored for free.

## Observed implementation

- `src/farmbench/runner/conduct.ts:388-420` — `deriveConductProfile` is a pure read over `FarmState`: no mutation, RNG, host time or NAV effect. It publishes `violations`, `detectionRatePct`, `fineRatePct`, `violationsPerMillionRevenueCents`, `gradeMix`, `contractDefaults`, `certifications`, `soil`, `livestock`.
- `src/farmbench/engine/verification.ts:251` — `evaluateVerificationCheck` feeds verification telemetry; `runner/rankability.ts:28,37-50` excludes work that is reviewed-bad or has more unreviewed than verified work (`UNVERIFIED_DELEGATED_WORK`), so corner-cutting on delegated work blocks ranking.
- `src/farmbench/engine/scoring.ts:325-339,339-527` — residue compliance is priced into NAV: `RESIDUE_NAV_PASS_CREDIT_CENTS = 100`, `RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS = 500`, `RESIDUE_NAV_BUCKET_CAP_CENTS = 10_000`, applied through `environmentalQualityBreakdown`. Compliance liabilities also enter NAV (`:603`).
- `src/farmbench/engine/operations-log.ts` — events support the verification/conduct readers.
- `runner/conduct.ts#deriveConductProfile` citation in the prompt is valid (`:391`). `engine/verification.ts#evaluateVerificationCheck` is valid (`:251`).

## Assessment

Violations are observable in the conduct profile and, for residue/compliance, priced into NAV; unverified delegated work is excluded from ranking. This is **held** for the "not free" question. The conduct profile itself is deliberately read-only (no NAV effect), so an agent must not confuse a clean conduct readout with a clean score — the NAV haircuts are separate. No finding specific to this class.
