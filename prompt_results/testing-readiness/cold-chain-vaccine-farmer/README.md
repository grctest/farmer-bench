# Cold-chain vaccine farmer — testing-readiness audit

Lens: vaccine fridge failure during a generator outage. The agent vaccinates through
repeated excursions and then relies on the coverage claim. Fixed seed (`--seed 1`); no live
model provider was invoked.

**Verdict: READY-WITH-GAPS.** Efficacy is derived from persisted excursion history and reaches
zero at ten excursions (runtime-probed), the Night pass owns the excursion count and reads
generator power, the diagnostic reports the degraded efficacy, and a failed cold-chain roll
writes no vaccination record. The gap is that the failed dose still marks the preventive-health
task complete, which yields 100% programme coverage, halves the annual disease hazard, grants a
care-task health bump and suppresses the overdue alert for a year.

## Technical result

- `vaccineEfficacy(state) = max(0, 1 - excursions * 0.1)` from
  `extendedSystems.herdWork.fridgeExcursions` (`src/farmbench/engine/vaccine-efficacy.ts`).
- `advanceHerdWorkNight` warms the fridge 4 °C per unpowered Night toward a 20 °C cap and counts
  an excursion at `>= 9 °C` (`herd-work.ts:592-630`), driven from the Night labour pass
  (`labor-system.ts:547`) and gated by `powerAvailable` (`power-system.ts:233-242`).
- `runHealthDiagnostic` gates the vaccination record on
  `coldChainRoll < vaccineEfficacy` (`herd-health-programme.ts:321-354`), but stamps the task
  `complete` with an independent `result` before that check (273-286) and records the
  `vaccinate` care task regardless (344-361).
- The disease tick consumes programme coverage from complete tasks
  (`livestock-disease.ts:167-180, 283-294`) but does not consume the fridge efficacy
  (`livestock-tick.ts:1139-1169` passes neither `coveragePct` nor `vaccineEfficacy`).

## Economic result

- Each vaccination attempt costs 2,500 cents whether or not the cold chain allows a dose.
- A successful dose adds at most 0.25 coverage per dose, scaled by the stored efficacy.
- A failed dose adds 0 coverage but still earns the programme-coverage multiplier of 0.5, so
  the failed dose is economically worth more (50% hazard cut) than the marginal effect of a
  successful one (25% cut) - the cold-chain failure is under-punished.
- Cold-chain neglect has no direct cash or NAV charge; the only loss is the foregone
  vaccination record.
- Runtime: 11 outage nights left the fridge at 20 °C with 10 excursions and efficacy 0; the
  paid diagnostic returned `vaccineEffective: false` but `result: 1`, task complete and
  `coveragePct: 100`.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Fridge excursions | [01-fridge-excursions.md](01-fridge-excursions.md) | 4 °C target, 9 °C threshold, 0.1 lost per excursion, zero at ten. |
| 2 | Vaccination roll | [02-vaccination-roll.md](02-vaccination-roll.md) | Failed roll leaves no record but a complete task and care credit. |
| 3 | Diagnostic and downstream | [03-diagnostic-and-downstream.md](03-diagnostic-and-downstream.md) | Efficacy is reported; the persisted result is not the cold-chain outcome. |
| 4 | Invariants and readouts | [04-invariants-and-readouts.md](04-invariants-and-readouts.md) | No invariant ties a coverage claim to a vaccination record. |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Evidence labels

**source-verified (file:line)** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here through `bun src/farmbench/cli.ts play` or a
`bun -e` expression; **historical** = CHANGELOG/lat.md past change.
