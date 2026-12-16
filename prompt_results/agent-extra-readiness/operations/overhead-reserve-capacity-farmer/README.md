# Overhead-reserve-capacity farmer — agent-readiness audit

Lens: per-phase overhead reserve, crew-hour slots and truck-slot bounds really constrain
dispatch. Persona: an AI agent calling `get_action_capacity` each phase and over-ordering until
the reserve binds, on a fixed-seed run through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The reserve is derived from live state and deducted from both the scheduler and the activation gate, and truck/machine slots really bound dispatch. The capacity tool reports total crew slots without netting already-bound operators (and no bound trucks), so its "schedulable" numbers overstate what dispatch can bind.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Reserve, crew hours and trucks are reported. |
| 2 | Capacity report | [02-capacity-report.md](02-capacity-report.md) | Report omits bound operators/trucks. |
| 3 | Reserve derivation | [03-reserve-derivation.md](03-reserve-derivation.md) | Reserve is state-derived and prorated per phase. |
| 4 | Crew-hour slots | [04-crew-hour-slots.md](04-crew-hour-slots.md) | `availableCrewHours` deducts rostered + overhead reserve. |
| 5 | Schedulable slots | [05-schedulable-slots.md](05-schedulable-slots.md) | Activation enforces machine/operator/truck caps. |
| 6 | Defaults | [06-defaults.md](06-defaults.md) | Baseline merged under live fleet/crew state. |
| 7 | Overload probe | [07-overload-probe.md](07-overload-probe.md) | Saturated orders queue with `phase_capacity`. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Reserve binds in settled work; report parity untested. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
