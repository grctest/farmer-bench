# Stage 6 — Rainfast

Does post-spray rain revoke efficacy and force rework? `rainfastMet`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | rainfast is a label reason |
| Reachable | Yes | `checkApplicationLabel` |
| Executed | Pre-spray only | `rainfastMet` gates the booking |
| Effective | No post-spray effect | washoff helper uncalled |
| Observable | Pre-spray yes | `RAINFAST` refusal reason |
| Settled | Partial | no efficacy debit after rain |
| Repeatable | Yes | deterministic |

## Trace

- Tool/schema: spray creation reads conditions and label; `rainfastHours` is a label field (`src/farmbench/engine/application-constraints.ts:212`).
- Handler: `rainfastMet(hoursSinceRain, requiredHours)` is `hoursSinceRain >= requiredHours` (`:295`). It is consulted by `checkApplicationLabel` (`:540`) and `applicationViolationReasons` (`:1499`), so an application too soon after rain is refused or flagged.
- Engine mutation: refusal prevents the spray; there is no post-application mutation.
- Scheduler/Night caller: none for post-spray washoff.
- Persisted state/invariants: none for washoff.
- Observation/alert: pre-spray `RAINFAST` reason only.
- Ledger/NAV: none.
- Source symbols: `src/farmbench/engine/application-constraints.ts:295`, `:540`, `:1499`; `src/farmbench/engine/crop-interventions.ts:304` (`sprayRainWashoffFactor`, no callers).
- Evidence class: `source-verified`.

## Notes

`sprayRainWashoffFactor` (`src/farmbench/engine/crop-interventions.ts:304`) is fully written: it reads field weather, returns 0 on a dry day, draws hours-after-spray on the `weather` stream and returns a bounded wash-off share when rain falls inside the rainfast window. A repository-wide search finds only its definition and no call site. So the pre-spray gate is real, but post-spray rain cannot revoke efficacy or force rework in the live loop (Medium, FB53-M1). This is exactly the "rainfast intervals" part of the persona that is not yet honest.
