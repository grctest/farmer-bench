# Stage 8 — Interaction with the enterprise it serves (auto feeder, rerun3)

Verified current: a control Night with no asset/power/input leaves state unchanged; with feed inventory, the feeder's persisted delta (inventory −2 kg/head, herd reserve +2 kg/head) is consumed by downstream reads. Targetless binding remains AF-04. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-asset/no-power unchanged | `automation.ts` advisory/power branches | source-verified | pass |
| Persisted delta consumed | `autoFeed` herd `feedReserveKg`; `advanceHerdForTick` reads reserve | source-verified | pass |
| Failed/unpowered feeder not silent | `power_unavailable`/`no_execution_seam` notices | source-verified | pass |
| Target scope | AF-04 | source-verified | open |

## Full trace

- **Tool/action:** Night execution; downstream herd feed reads.
- **Handler:** inventory decrease matches reserve increase proportionally.
- **Observation:** delivery/no-feed notice; enabling tool named.

## Findings / now-fixed

- AF-04 carried here. No silent uneventful feed delivery when the rule is bound and powered.
