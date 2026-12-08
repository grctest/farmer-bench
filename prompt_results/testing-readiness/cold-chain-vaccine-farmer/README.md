# Cold-chain vaccine farmer

Index for the cold-chain test of the herd vaccine cold chain and preventive herd-health path.

## Overall verdict

**Partially functional.**

The cold chain is real and state-owned: fridge excursions persist on the herd-work seam, `vaccineEfficacy` derives from that persisted count, a failed cold-chain roll writes no vaccination record, and the Night caller couples generator power into the fridge. The gap is in the *observable* stage: the persisted task outcome for a vaccination is an independent draw, and `get_herd_health_status` never surfaces cold-chain efficacy, effectiveness or the vaccination records. A failed vaccination can therefore be shown later as a completed, successful task and counted by `healthProgrammeCoverage`.

## Technical vs economic result

- Technical: the efficacy decay, failed-roll behaviour and disease coupling are implemented and source-verified. The observability of the outcome is incomplete.
- Economic: a degraded cold chain lowers coverage and raises infection risk through `vaccinationCoverageFor`, but the agent cannot see the degraded state from the status readout, so it cannot make a correct economic decision after an excursion.

## Documents

- [stage-cold-chain.md](stage-cold-chain.md) — fridge excursion, power coupling and efficacy decay.
- [stage-vaccination.md](stage-vaccination.md) — cold-chain roll, vaccination record and no-record-on-failure.
- [stage-diagnostic-observation.md](stage-diagnostic-observation.md) — what the diagnostic returns versus what is persisted and surfaced.
- [stage-downstream-disease.md](stage-downstream-disease.md) — disease risk and NAV consequence of an unprotected herd.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings.
- [verification.md](verification.md) — evidence, queries and limits.

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days (1,460 ticks). Runtime was **not re-probed** in this audit; verdicts rest on source and committed artifacts.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged after re-verification against current source).

Counts: confirmed 3, corrected 0, invalidated 0, new 1. CCV-1/CCV-2/CCV-3 are confirmed; NEW-01 records that `get_herd_health_status` is scoped to one herd but returns farm-wide programme coverage. See `findings-and-fixes.md` and `verification.md`.
