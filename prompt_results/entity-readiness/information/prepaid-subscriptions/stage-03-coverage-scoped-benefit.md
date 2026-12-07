# Stage 3 - Coverage-scoped benefit

`adviceSubscriptionMultiplier` reduces noise only for covered sources, and an uncovered source
keeps its published error band.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | per-source multipliers in `get_subscriptions`, info-economy.ts:573-583 | source-verified |
| Executed - uncovered returns 1 | Pass | early return when no active subscription covers `sourceId`, info-subscriptions.ts:258-264 | source-verified |
| Executed - kind and coverage | Pass | `coveredNoiseMultiplier` filters both `coveredSourceIds` and `kinds`, info-subscriptions.ts:229-245 | source-verified |
| Executed - kind branches | Pass | weather_service->weather; analyst/dealer->market+advisory; agronomist/extension/neighbour->agronomy; default->advisory, info-subscriptions.ts:265-286 | source-verified |
| Effective - get_advice | Pass | `subscriptionMultiplier` enters `fidelityMultiplier`, info-advice.ts:549-567 | source-verified |
| Effective - scouting | Pass | `scoutingSubscriptionMultiplier` focus-scoped, info-subscriptions.ts:207-222; call site info-economy.ts:652-656 | source-verified |
| Effective - strip trial | Partial | `subscriptionNoiseMultiplier(..., ['agronomy'])` is kind-scoped, not source-scoped, info-economy.ts:952-954 | source-verified |
| No truth leak | Pass | only multiplies noise; value still from `adviceObservation`, info-advice.ts:596-601 | source-verified |
| Observable | Pass | `sourceNoiseMultipliers` map, info-economy.ts:573-583 | source-verified |
| Repeatable | Pass | coverage re-evaluated from active records each call | source-verified |

## Trace

- Public tool/action: `get_advice` (info-advice.ts:238), `get_subscriptions` (info-economy.ts:550).
- Registration/availability: phase `*`, observe domain, no predicate.
- Handler: info-advice.ts:273-801; info-economy.ts:556-587.
- Engine mutation: none for benefit; read-only multipliers.
- Scheduler/Night: none.
- Persisted state/invariants: `subscriptionRecords`.
- Observation/alert: `sourceNoiseMultipliers`.
- Ledger/NAV: n/a.
- Symbols: `adviceSubscriptionMultiplier`, `coveredNoiseMultiplier`,
  `subscriptionNoiseMultiplier`, `scoutingSubscriptionMultiplier`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

The source-bound path (`adviceSubscriptionMultiplier`) is correct: an uncovered source keeps 1,
and a covered source only gets the kinds its feed belongs to. The older kind-scoped
`subscriptionNoiseMultiplier` is still used for the `get_subscriptions` headline (explicitly
labelled "not per-source", info-economy.ts:568-572), for scouting, and for strip trials - a known
coarse path rather than a hidden one (SUB-05, Low).
