# Cold-chain vaccine farmer — testing-readiness audit

Lens: vaccine fridge failure during a generator outage. The agent vaccinates through
repeated excursions and then relies on a coverage claim. Fixed seed assumed (`--seed 1`);
no live model provider is invoked.

**Verdict: READY.** Efficacy is derived from persisted excursion history (ten excursions
zero it), the Night pass owns the excursion count and reads generator power, a failed
cold-chain roll writes no vaccination record, and the diagnostic reports the same number.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Fridge excursions | [01-fridge-excursions.md](01-fridge-excursions.md) | 4 °C target, 9 °C threshold, 0.1 efficacy lost each. |
| 2 | Vaccination roll | [02-vaccination-roll.md](02-vaccination-roll.md) | Failed roll leaves no record and no coverage. |
| 3 | Diagnostic and downstream cost | [03-diagnostic-and-downstream.md](03-diagnostic-and-downstream.md) | Coverage is computed; unprotected herd takes the disease hit. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
