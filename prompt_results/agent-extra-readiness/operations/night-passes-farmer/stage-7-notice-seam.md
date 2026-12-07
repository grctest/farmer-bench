# Stage 7: Notice seam

Do most rule kinds emit `no_execution_seam` notices instead of proposing work orders?

**Verdict: Functional by design, but the agent-facing semantics are narrow.** In a standard opening with no automation assets, every non-irrigation rule is advisory.

| Trace field | Evidence |
|---|---|
| Tool/schema | `AutomationRuleState` (`advanced-systems-state.ts:382-403`) |
| Registration/availability | `set_automation` accepts all `AUTOMATION_RULE_KINDS` |
| Handler | `irrigation_timer` → propose/activate `irrigate_run` work order (`automation.ts:624-676`); other kinds → bound asset effect (`:682-739`) |
| Engine mutation | advisory path appends an `AUTOMATION_RULE_ADVISORY` notice with reason `no_execution_seam` (`automation.ts:688-702`) |
| Scheduler/Night caller | `scheduler/index.ts:2100-2133` |
| Persisted state/invariants | rule list unchanged by the advisory path |
| Observation/alert | notice plus execution reason |
| Ledger/NAV | none on the advisory path |
| Source symbol | `src/farmbench/engine/automation.ts#runNightAutomations` |
| Evidence class | source-verified |

Count: of the 6 kinds, **1** (`irrigation_timer`) can propose a work order; **5** execute a capital asset (and emit the advisory only when no serviced asset is bound or power is unavailable). So "most kinds emit `no_execution_seam`" is true only before the matching asset is bought and serviced. That is a coherent capital-automation design, but an agent reading "standing rules" may expect work orders; the advisory notice correctly names `buy_automation` as the enabling action. Recorded as FB-08-03 (Low).
