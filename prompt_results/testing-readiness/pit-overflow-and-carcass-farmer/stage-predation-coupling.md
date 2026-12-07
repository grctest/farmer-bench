# Stage: predation coupling from uncollected carcasses

Path: uncollected carcasses should raise disease-introduction pressure rather
than vanish. Design authority:
`lat.md/livestock-systems.md#Predation and barn hygiene`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | n/a (passive) | No tool; effect is derived from herd predation state. |
| Reachable | yes | `predationIntroductionMultiplier` returns 1 without a predation seam, otherwise prices bedding, pests, disposal method and uncollected carcasses (`src/farmbench/engine/predation.ts:827-846`). |
| Executed | yes (source) | Consumed in `src/farmbench/engine/livestock-tick.ts:1118`. |
| Effective | yes | Each uncollected carcass adds `0.02` to the multiplier, on top of bedding/pest terms and the disposal-method `diseaseFactor`. |
| Observable/recoverable | yes | `predationAlerts` publishes outstanding work and remaining deadline hours (`predation.ts:848-865`); overdue notice carries `enablingTool` (`:818`). |
| Settled/durable | yes | Derived from persisted herd/predation state each tick. |
| Repeatable/economical | yes | Multiplier is recomputed every tick from the live uncollected count. |

## Per-stage trace

- Handler: none; pure derivation `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`.
- Scheduler caller: livestock tick, `src/farmbench/engine/livestock-tick.ts:1118`.
- Persisted state: `herd.predation` (bedding, pests, disposal method) and the
  death/care movements used by `uncollectedCarcassCount`.
- Observation: `predationAlerts` plus the `DEAD_STOCK_OVERDUE` notice.
- Ledger/NAV: indirect via disease incidence and herd condition.
- Source symbol: `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`,
  `#predationAlerts`.
- Evidence class: source-verified.

## Assessment

Fully functional. Carcasses are not silently dropped: they raise the
introduction multiplier and surface a deadline alert. No finding.
