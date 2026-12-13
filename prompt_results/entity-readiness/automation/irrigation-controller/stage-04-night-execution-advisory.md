# Stage 4 - Night execution and the advisory trap

**Verdict: Partially functional.** The timer branch always executes (creates a work order), and the tuning effect runs only with a serviced, powered asset; the auto-activation path is broken (IC-H1).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Scheduler runs at Night | Pass | source-verified | `scheduler/index.ts:2236-2245` |
| Default seed | Pass | source-verified | `automation.ts#runNightAutomations` (498-503) |
| Controller required for tuning | Pass | source-verified | `assetForRule` (518-524); worn assets excluded (`automation-assets.ts:349-358`) |
| Power gate for tuning | Pass | source-verified | `powerAvailable && automationLoadWithinBackup` (525) |
| Advisory no production change | Pass | source-verified | non-irrigation advisory path only appends a notice (694-711) |
| Timer executes without an asset | Pass | source-verified | the field/work-order branch does not require `controller` (537-683) |
| `power_unavailable` path | Pass | source-verified | 586-612 with a durable notice |
| Stale/pending handling | Pass | source-verified | 560-629 |
| `applied` truthful | **Partial** | source-verified | `applied: true` is pushed even when the order is only proposed (`needs_activation`), 671-682 |
| Auto-activation | **Fail** | source-verified | see stage 5 / IC-H1 |

## Trace

Night order per enabled `irrigation_timer` rule: (1) controller tuning when an asset, power and backup exist; (2) field existence and moisture threshold (`triggerPct ?? 40`); (3) stale-order cancellation; (4) power gate; (5) pending check; (6) plan + create `irrigate_run` order with `{kind:'irrigate_field', mm: amount ?? 6}`; (7) optional auto-activation.
