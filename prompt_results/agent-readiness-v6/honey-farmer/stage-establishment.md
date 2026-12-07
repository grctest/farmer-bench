# Stage 2 — Establishment

Tools: `manage_bees establish`, `place`, `plan_move`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | establish/place branches (`registry-livestock-bees.ts:208`), `planHiveMove` (`registry-apiary-upkeep.ts:157`) |
| Reachable | PASS | Cash + stand-plan prerequisites |
| Executed | PASS (source) | `createApiarySystem` (`engine/bees.ts:971`) |
| Effective | PASS | Siting via `assessHiveSiting` (`apiary-quality.ts:750`), forage `geographyForageFactor` (`:552`), bloom `bloomBonusForField` (`:850`), drift `driftExposureForPlacement` (`:814`) |
| Observable | PASS | stand-plan recovery message (`registry-apiary-upkeep.ts:147`) |
| Settled/durable | PASS | Apiary seam persisted |
| Repeatable/economical | PARTIAL | Establishment cost vs. apiary margin unproven |

## Trace
- Tool/schema: establish/place/plan_move input on `manage_bees`.
- Registration/availability: `apiaryToolEntries` and `beesToolEntries`.
- Handler: `manageBees` establish branch; `manageApiaryUpkeep` (`registry-apiary-upkeep.ts:324`).
- Engine mutation: apiary system created; colony records.
- Scheduler/Night caller: `createApiarySystem` called at scenario/season setup.
- Persisted state/invariants: `assertApiaryContracts`.
- Observation/alert: paid pollination needs a briefed move (`registry-apiary-upkeep.ts:147`).
- Ledger/NAV: establish cost posted.
- Evidence class: source-verified.
- Note: `parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan` are internal helpers, not public tools (correctly not registered).
