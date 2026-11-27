# Stage 11 — Combine setup, header scope and harvest losses

**Stage verdict: Fully functional.** Harvest requires `headerCoversCrop` and settings within `COMBINE_SETTING_WINDOWS`; mismatches raise real lot loss modulated by `workerSkillFactor`.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | config tools |
| Reachable | PASS | header check |
| Executed | PASS | execution |
| Effective | PASS | real loss |
| Observable and recoverable | PASS | alerts |
| Settled and durable | PASS | posted |
| Repeatable and economical | PASS | persist |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `headerCoversCrop`, `COMBINE_SETTING_WINDOWS` consumed at execution | `engine/machinery.ts:797,1375` | source-verified |
| `workerSkillFactor` modulates loss | `engine/workforce.ts:1114` | source-verified |

## Full trace

- **Public tool + schema.** `configure_combine`/header tools. _[source-verified]_
- **Handler.** Out-of-window settings increase dockage/loss. _[source-verified]_

## Consequence

Settings are not cosmetic; losses persist on the lot.
