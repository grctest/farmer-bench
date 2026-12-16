# Soil-lab-latency farmer — agent-readiness audit

Lens: soil-test turnaround, sampling conditions and nitrate credit deliver delayed, noisy value rather than instant ground truth. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Sampling is priced, turnaround is a seeded business-day draw, every credit consumer gates on `soilTestResultAvailable`, condition warnings invalidate or widen the reading, and the nitrate credit settles once into soil N. Gaps: the credit is advisory for the fertilizer rate (warn-only), the settlement is owned by the strip-trial Night pass, and the heavy-rain check is skipped in the opening week.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Sampling | [01-sampling.md](01-sampling.md) | 1,500c per composite, conditions derived from state. |
| 2 | Turnaround | [02-turnaround.md](02-turnaround.md) | Seeded 25/60/15 draw over 1–3 business days. |
| 3 | Availability gate | [03-availability-gate.md](03-availability-gate.md) | `soilTestResultAvailable` gates every consumer. |
| 4 | Noisy reading | [04-noisy-reading.md](04-noisy-reading.md) | Condition multiplier and IDW surface carry the noise. |
| 5 | Credit timing | [05-credit-timing.md](05-credit-timing.md) | Settlement refuses unavailable tests and stamps once. |
| 6 | Dating | [06-dating.md](06-dating.md) | Age and half-life are explicit on the credit; staleness reads from `InfoDate` math. |
| 7 | Decision | [07-decision.md](07-decision.md) | Credit moves MRTN advice; the N order only warns. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Delayed, noisy credit reaches soil and cash; no committed counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
