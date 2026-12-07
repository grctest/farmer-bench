# Soil-lab-latency farmer audit

Narrow lens: soil-test turnaround, sampling conditions and nitrate credit deliver delayed, noisy value rather than instant ground truth.

## Overall verdict

**Partially functional.** Turnaround is seeded and business-day aware, readiness gates every credit consumer, sampling conditions drive an uncertainty multiplier, and Night settlement applies the nitrate credit to field soil exactly once. But the credit does not change the applied `fertilise_field` N rate (it only warns), the settlement state is never surfaced by any observing tool, and a `scout_field_visit` cannot vary soil sampling conditions.

## Technical vs economic result

- Technical: sampling, turnaround, availability gating, noisy readings, credit timing and dating work; decision linkage is advisory and settlement observability is missing.
- Economic: the test cost hits cash immediately (`professional_fees`), while the nitrate value arrives later through soil N and yield. Cash benefit is indirect; no profitability claim is made (`README.md:3` reports the scripted reference year unprofitable on seeds 1-3).

## Documents

- [stage-1-sampling.md](./stage-1-sampling.md)
- [stage-2-turnaround.md](./stage-2-turnaround.md)
- [stage-3-availability-gate.md](./stage-3-availability-gate.md)
- [stage-4-noisy-reading.md](./stage-4-noisy-reading.md)
- [stage-5-credit-timing.md](./stage-5-credit-timing.md)
- [stage-6-dating.md](./stage-6-dating.md)
- [stage-7-decision.md](./stage-7-decision.md)
- [stage-8-evidence-settlement.md](./stage-8-evidence-settlement.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)
