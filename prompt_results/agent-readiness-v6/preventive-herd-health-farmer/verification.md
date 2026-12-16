# Verification - preventive-herd-health-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `run_herd_diagnostic` rejects a not-due task with `nextDueDay` unless `allowEarly` | source-verified |
| Caller `operatorSkill` is not the authority at the tool boundary | source-verified |
| `advanceHerdWorkNight` is called from `createLaborSystem` | source-verified |
| Fridge warms only when power is unavailable and efficacy decays 0.1 per excursion | source-verified |
| `callVetLivestock` does not write the care ledger | source-verified |
| `programmeCoveragePct` feeds disease risk, not sale permission | source-verified |

## Not proved

- Dispatcher success of each herd-health action (runtime).
- Disease-rate reduction from a full programme in a live season.
- Profitability of prevention on any seed.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: two herds, one on a complete programme and one with scheduled tasks deliberately skipped; record infections, vet fees, blocked sale days, herd value and NAV over 365 days. Separately call `call_vet` and inspect `careStatus` before/after.
