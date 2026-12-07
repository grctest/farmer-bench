# Stage 3: Night runner

Does `runNightAutomations` fire every rule in the documented order?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `runNightAutomations(state, clock, seed, containment)` (`automation.ts:492-812`) |
| Registration/availability | exported; live caller `scheduler/index.ts:2100-2107` |
| Handler | fixed pre-passes then `for (const rule of rules)` in stored order (`automation.ts:506-509`) |
| Engine mutation | infrastructure/drainage/waste/maintenance/labour pre-passes (`:501-505`); rule effects (`:509-739`); asset sweep (`:745-783`); protected structures (`:784-794`); power advance (`:797`) |
| Scheduler/Night caller | only from the scheduler at Night |
| Persisted state/invariants | `lastAutomationNight` written when executions exist (`:798-810`) |
| Observation/alert | executions converted to `AUTOMATION_EXECUTED` notices by the caller |
| Ledger/NAV | maintenance, labour, energy, generator fuel |
| Source symbol | `src/farmbench/engine/automation.ts#runNightAutomations` |
| Evidence class | source-verified |

Ordering is deterministic: rules execute in the persisted array order, then any bound-but-unworn assets are swept, then power advances. Within a Night an asset is worn at most once (`wornAssets`, `:508,721-732,748`). The docs do not promise a sort, so array order is the contract; `set_automation` owns insertion order.
