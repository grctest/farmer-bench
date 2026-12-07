# Stage: split gate

Path: split an unhealthy colony or one inside a withdrawal; split twice in a row.
Design authority: `lat.md/livestock.md#Apiary#Shared apiary gates`,
`lat.md/tool-domains.md#Bee and apiary actions`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `manage_bees action=split` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:213`). |
| Reachable | yes | Handler gate at `registry-livestock-bees-actions.ts:1025-1039`. |
| Executed | yes (source) | `splitGate` at `src/farmbench/engine/apiary-gates.ts:87-124`. |
| Effective | partial | Health, population, queenright, withdrawal and syrup gates work; the recovery gate does not (F1). |
| Observable/recoverable | yes | `splitReady` and `splitBlockers` published at `src/farmbench/engine/observe-views.ts:2798-2799`; rejection echoes blockers. |
| Settled/durable | partial | No recovery stamp is persisted on the parent (F1). |
| Repeatable/economical | no | An immediate second split is not blocked (F1). |

## Per-stage trace

- Engine: `src/farmbench/engine/apiary-gates.ts#splitGate`.
- Gates enforced: queenright (`:95-97`), population ≥ 10,000 (`:98-100`),
  health ≥ `SPLIT_MIN_HEALTH_PCT` = 50 (`:101-103`, constant `:34`),
  honey withdrawal (`:104-109`), syrup ≥ 5 kg (`:110-112`).
- Recovery: `if (entry.lastSplitTick !== undefined && entry.lastSplitTick > ticks)`
  (`:113-115`). `lastSplitTick` has no writer anywhere in `src/farmbench`
  (grep returns only the declaration at `apiary-gates.ts:17` and this read).
  `splitRecoveryUntilTick` (`:126-131`) is never called.
- Handler: `manageBeesSplit` updates the parent without stamping
  `lastSplitTick` (`registry-livestock-bees-actions.ts:1144-1156`).
- Source symbol: `src/farmbench/engine/apiary-gates.ts#splitGate`,
  `#SPLIT_RECOVERY_DAYS`, `#splitRecoveryUntilTick`.
- Evidence class: source-verified.

## Assessment

The health gate is authoritative, but the recovery window is not implemented.
See F1.
