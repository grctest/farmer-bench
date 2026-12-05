# 3 — Timed AI (prompt 70)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

Trace: Night passes in canonical order —
`engine/labor-system.ts#runNightDomainPasses` (l.818) calls
`advanceReproductionNight(next, clock, seed)` at l.830 →
`engine/systems.ts#createStandardSystems` (l.155) installs the labor system
(l.193). One completed pass per protocol (guard `protocol.completed`, l.238);
overdue protocols resolve on the next Night after their AI date, using the
**AI-date** weather (`weatherForRunDay` at `aiYearIndex/aiDay`, l.247) and a
seeded draw keyed to `protocol.aiDay` on stream `breeding.conception`
(l.258-270), so late resolution does not re-roll.

Chance chain (all source-verified): `syncProtocolConception`
(`engine/livestock-genetics.ts:886`) → `conceptionProbability`
(`engine/livestock-ration.ts:547`): semen `standard` 0.68 (`SEMEN_CONCEPTION`
l.520) × heat-detection `synchronized` 1.05 × tank factor (no nitrogen input ⇒
1) × heat factor from AI-day `tMaxC`; then × protocol efficacy (1.0/1.05/1.1)
at l.271. Baseline ≈ 0.714 × efficacy before heat.

Gaps:
- **Sire/semen/nitrogen dead inputs (AR-04):** the Night caller passes no
  `insemination`; `syncProtocolSireSelection` (l.862) always returns
  `sireId=''`, `semenSku='standard'`. `SEMEN_FEES_CENTS` are never charged on
  this path. Documented in `lat.md/livestock.md` Detail levels ("supplies none
  by default") — intent is baseline, but the persona has no lever.
- **Succeeded ≠ pregnant (AR-06):** `succeeded` is set from the draw even when
  the herd is no longer open and the `bred` mutation is suppressed (l.282-295).
  Status then reports a "succeeded" protocol for a non-pregnant herd.
- No failure alert, rebook prompt, or semen/heat explanation is emitted;
  recovery is "notice absence in status, book again".
