# Stage 5: Capital rules

Do capital automations produce real effects, not just notices?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `buyAutomationAsset` (`automation-assets.ts:146`); `applyAutomationEffect` (`automation-effects.ts:567-600`) |
| Registration/availability | `buy_automation`, `service_automation`, `get_automation_status` tools; Night loop |
| Handler | `executeAutomationAsset` (`automation.ts:185-219`) evaluates the effect first and wears the asset only when it did work |
| Engine mutation | all nine asset kinds are handled: `auto_feeder`, `egg_collector`, `robotic_milker`, `auto_scraper`, `ventilation_controller`, `irrigation_controller`, `grain_dryer_controller`, `security_camera`, `generator_auto_transfer` (`automation-effects.ts:574-599`) |
| Scheduler/Night caller | `automation.ts:730-783` |
| Persisted state/invariants | asset condition via `useAutomationAsset`; maintenance and labour posted (`automation.ts:504-505`) |
| Observation/alert | `AUTOMATION_EXECUTED` notices plus effect notes; `get_automation_status` reports condition/service |
| Ledger/NAV | capital on purchase, annual maintenance, residual labour (`chargeAutomationLabourNight`, `automation.ts:228-271`), energy, generator fuel |
| Source symbol | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` |
| Evidence class | source-verified |

Effects route through existing inventory/herd/soil seams rather than minting values directly, and a no-op effect (`NO_OP_EFFECT_CODES`, `automation.ts:115-123`) does not wear the asset. A serviced asset with no enabled rule records `no_enabled_rule` instead of executing (`automation.ts:747-757`), so the rule layer is authoritative.
