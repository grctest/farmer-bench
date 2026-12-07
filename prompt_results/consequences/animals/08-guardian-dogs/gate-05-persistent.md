# Gate 5 - Persistent

Health, care ages, walk stamps, yard, assignments, predation history and mortality debt must
survive documented boundaries.

| Trace item | Evidence |
|---|---|
| Stamped state | `predation.guardianWalkYearIndex/Day` (herd-state augmentation, species-husbandry.ts:33-41), `yardSiting` (herd-state.ts:242), `guardianHerdIds` (390), `predation.events` (382), care `recentTasks` (herd.care). |
| Boundary arithmetic | Freshness uses absolute `yearIndex*365+day` (species-husbandry.ts:595-601), so a year rollover neither resets nor refreshes a stamp. |
| Debt | Predation deaths become `death` movements; paired disposal (`pairedDisposalClear`, predation.ts:184-193) keeps undisposed deaths counted across ticks. |
| Invariants | `assertPredationState` validates events/controls/disposal/hygiene/walk/guardian refs (invariants-livestock.ts:181-247). |
| Reset check | No code path resets walk stamps, yard or assignments at year rollover; replacement purchase creates a new herd record and does not copy a prior dog's walk (registry-livestock-sales.ts:2056-2120). |

## Verdict: Fully functional
State is stored as persisted ordinals and bounded records with no year-boundary reset observed. A
replacement dog starts without the prior dog's protection.
