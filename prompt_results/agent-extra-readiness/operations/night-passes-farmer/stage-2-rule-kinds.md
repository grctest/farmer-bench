# Stage 2: Rule kinds

Is `AUTOMATION_RULE_KINDS` the complete set the engine actually processes?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `AUTOMATION_RULE_KINDS` (`advanced-systems-state.ts:371-378`): `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`, `set_milking` |
| Registration/availability | shared validation authority for `set_automation`, state invariants and the Night loop |
| Handler | `runNightAutomations` (`automation.ts:492-812`): `irrigation_timer` handled specially (`:511-677`), every other kind via `assetForRule` (`:682-739`) |
| Engine mutation | asset effects via `applyAutomationEffect` |
| Scheduler/Night caller | `scheduler/index.ts:2100-2107` |
| Persisted state/invariants | `assertAdvancedSystemsState` validates the rule list |
| Observation/alert | execution notices per rule (`scheduler/index.ts:2109-2133`) |
| Ledger/NAV | effects may post (drying energy, labour upkeep) |
| Source symbol | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` |
| Evidence class | source-verified |

Every kind has at least one matching asset profile `ruleKind` (`automation-profiles.ts:68-170`): `auto_feeder`, `set_milking`, `overnight_work_continuation` (scraper, dryer, egg collector), `frost_heater`, `irrigation_timer`, `security` (generator transfer, camera). So the constant is a superset neither missing a processed kind nor listing a kind with no seam.
