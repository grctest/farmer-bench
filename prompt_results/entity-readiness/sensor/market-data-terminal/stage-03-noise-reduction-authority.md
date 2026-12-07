# Stage 3 - Noise reduction authority

`marketSensorMultiplier` tightens advice error from installed terminals only, never from
hidden prices or a caller override.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - band | Pass | `noiseMultiplier: 0.7`, info-sensors.ts:91 | source-verified |
| Executed - authority | Pass | `marketSensorMultiplier` = `sensorNoiseMultiplier(...['market_terminal'], null, current)`, info-sensors.ts:242-247 | source-verified |
| Executed - only installed sensors | Pass | reads `info.sensors`, not caller args, info-advice.ts:543-548 | source-verified |
| Effective - price topic | Pass | `sensorMultiplier` enters `fidelityMultiplier`, info-advice.ts:543-567, then `noise`, :579-595 | source-verified |
| Effective - other market topics | Partial | terminal applies only when `topic === 'price'`; basis/hta/options/supply_shock get `1`, info-advice.ts:543-548 | source-verified |
| No caller override | Pass | no price/fidelity argument is read from input; aliases are ids only, registry-types.ts:287-356 | source-verified |
| No hidden-price leak | Pass | truth is used internally; returned `value`/`errorBand` come from `adviceObservation`, info-advice.ts:596-601; `decisionUsable: false`, :742 | source-verified |
| Observable | Pass | `marketSensorMultiplier` and before/after bands reported, info-advice.ts:772-786 | source-verified |
| Prompt exposure | Stale claim | `buildDayPrompt` has no sensor reference, prompt.ts:492-...; the agent sees the signal through `get_advice` output | source-verified |

## Trace

- Public tool/action: `get_advice` (info-advice.ts:238, action `get_advice`).
- Registration/availability: phase `*`, observe domain, no predicate; explicit `inputSchema`
  info-advice.ts:246-270.
- Handler: info-advice.ts:273-801.
- Engine mutation: advice read + pending signal records (info-advice.ts:613-724).
- Scheduler/Night: pending advice delivery (see advice delivery path).
- Persisted state/invariants: `infoNetwork.adviceReads`, `pendingAdviceRequests`,
  `adviceRequestKeys`.
- Observation/alert: `adviceAlerts`, returned bands.
- Ledger/NAV: visit fee via ledger, info-advice.ts:626-645.
- Symbols: `marketSensorMultiplier`, `adviceSubscriptionMultiplier`, `advisedLagDays`,
  `advisedVisitCostCents`, `adviceObservation`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

The terminal is a genuine input to price-read fidelity and cannot be set by the caller. Two
limits are noted, not critical: the benefit is scoped to `topic === 'price'` (MT-05), and it
applies to every price source rather than a per-source coverage set - acceptable because the
terminal is farm-wide, but the prompt's "covered market sources" wording overstates the
granularity.
