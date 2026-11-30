# Audit index — Extension bulletin advice (renewed 2026-11-30)

**Overall verdict: Partially functional.** Technical support: adviceRequestKeys, advanceAdviceNight and deliveredSignals are live with a 0.15 band floor. Economic result: No profitability claim; the free read moves price only inside the 100 bps cap.

**Core gap:** EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium.

**Renewal note.** Source-only renewal on 2026-11-30 against current `src/farmbench`. Evidence labels: **source-verified** (direct current-source read), **committed-artifact** (prior dated report), **runtime-probed** (none), **historical** (superseded). No live provider, full suite or `bun test` was run.

## Renewal (current source, 2026-11-30)

Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`.

Verdict after renewal: **Partially functional**. Core-gap summary: EB-01/EB-02/EB-03 (100 bps price-signal cap, owner-hour charge, unverifiable economics) remain Medium.

## Stages

- [Stage 1: Identity and published profile](stage-01-identity-profile.md)
- [Stage 2: Zero-fee access and real cost](stage-02-zero-fee-real-cost.md)
- [Stage 3: Advice generation and error band](stage-03-advice-error-band.md)
- [Stage 4: Lag and decision value](stage-04-lag-decision-value.md)
- [Stage 5: Conflict and disclosure](stage-05-conflict-disclosure.md)
- [Stage 6: Observation and persistence](stage-06-observation-persistence.md)
- [Stage 7: Failure modes and recovery](stage-07-failure-recovery.md)
- [Stage 8: Profit, invariants and repeatability](stage-08-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Findings and verification

- [Ranked open findings, resolved items and regression scenarios](findings-and-fixes.md)
- [Source-read verification record](verification.md)
