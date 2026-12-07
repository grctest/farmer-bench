# Stage 8 - Winter lay-up and cold start

## Stage question

Does `lay_up_machine` post 8,500 c and get applied by the machinery system at Night, does summer diesel in a freeze carry a 0.25 cold-start risk, and does cold exposure take up to 8% per night for at most 6 exposures a year from persisted state rather than a notice?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `lay_up_machine` provider-visible with an explicit schema (`machinery-logistics.ts:1391-1616`). |
| Reachable | Pass | source-verified | Opening machine shed (3,000 sq ft) provides covered storage. |
| Executed | Pass | source-verified | Tool posts the cost and stamps `laidUp`; Night `applyMachineLayUp`/`applyMachineColdExposure` run. |
| Effective | Pass | source-verified | Laid-up machines take zero cold loss; exposed machines lose condition. |
| Observable & recoverable | Pass | source-verified | `MACHINE_LAID_UP`/`MACHINE_COLD_EXPOSURE` notices; `unlay_up_machine` reversal. |
| Settled & durable | Pass | source-verified | `coldExposureCount`, `lastColdExposure*`, `layUpYearIndex` persist. |
| Repeatable & economical | **Partial** | source-verified | The "6 exposures" cap is not implemented as a cap. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 8,500 c lay-up | `src/farmbench/engine/machinery-system.ts:2318` (`MACHINE_LAY_UP_COST_CENTS`); tool `machinery-logistics.ts:1521` | source-verified | Confirmed |
| Night lay-up | `machinery-system.ts:679-681,2404` (`applyMachineLayUp`) | source-verified | Wired |
| Cold-start risk 0.25 | `machinery.ts:1491` (`COLD_START_UPSET_PCT`), `:1494-1500` (`coldStartFailureRisk`) | source-verified | Confirmed |
| Up to 8%/night | `machinery.ts:1525-1542` (`machineColdExposureLossPct`) | source-verified | Confirmed |
| Decaying per-night loss, no 6-cap | `machinery-system.ts:2574-2593` | source-verified | Implemented as decay |
| Lay-up clears exposure | `machinery-system.ts:2563` (`layUpCoverActive`) | source-verified | Wired |

## Full trace

- Public tool: `lay_up_machine` (`machinery-logistics.ts:1391`), `unlay_up_machine`.
- Handler: validates storage shed, cash, busy state; posts repairs/cash 8,500 c; stamps `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`.
- Engine mutation: Night `applyMachineLayUp` auto-lays up in the freeze window when a shed exists; `applyMachineColdExposure` charges condition loss for exposed fuel-regime machines via `withRecomputedResale`.
- Scheduler/Night: both in the Night branch (`machinery-system.ts:675-686`).
- Observation: `MACHINE_LAY_UP_NOTICE`, `MACHINE_COLD_EXPOSURE`, and the advisory comparator (`machinery.ts:1569`).
- Ledger/NAV: one 8,500 c posting; cold loss reduces resale/NAV.
- Invariants: `coldExposureCount` non-negative; condition 0..100.

## Source-verified specifics

- `coldStartFailureRisk` is 0 for winter diesel and 0.25 for summer diesel below freezing.
- The cold loss is `baseLoss * max(0.1, 1/(1+count*0.25))`, so it decays with each exposure instead of stopping after six.

## Gaps

- **C7-F04 (Low)**: the prompt's "at most 6 exposures a year" is not enforced; source uses a decaying multiplier with no annual cap. The 8% per-night ceiling is real.
