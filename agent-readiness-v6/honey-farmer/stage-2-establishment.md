# Stage 2 — Establishment (honey)

**Stage verdict:** Partially functional.

**Scope:** `manage_bees establish`, `place`, `plan_move` and the helpers `parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, `assessHiveSiting`, `geographyForageFactor`, `bloomBonusForField`; siting, distance/night timing, contract terms and unique colony ids.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`, `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#planHiveMove` | source-verified | One `manage_bees` entry; upkeep split out. |
| Provider schema / aliases | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`, `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | source-verified | Group registrations. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Action routing. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-bees.ts:115` | source-verified | `colonyId = B-${apiary.length+1}`. |
| Engine mutation | `src/farmbench/engine/bees.ts#createApiarySystem` (708), `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (621) | source-verified | Colony/siting state. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Apiary night pass via bee system. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-foundation.ts:456` | source-verified | Duplicate colony ids rejected. |
| Observation | `src/farmbench/engine/observe-views.ts` | source-verified | Apiary alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Establishment posts cash/apiary. |

## Positive path

`establish` buys a colony and posts balanced entries; `place` upserts a siting seam; a reserved colony without a stand plan returns `STAND_PLAN_REQUIRED` naming `manage_bees`/`plan_move`.

## Negative / guard path

Colony ids are derived from `state.apiary.length + 1`. After winter loss removes B-006 from a six-colony array, a new `establish` writes B-006 again, and the next persisted read throws duplicate colony ids.

## Findings

- HNY-01 (Critical): length-derived colony id reuse — [findings-and-fixes.md](findings-and-fixes.md).
- HNY-02 (Critical): same-day move notice id collision — [findings-and-fixes.md](findings-and-fixes.md).
