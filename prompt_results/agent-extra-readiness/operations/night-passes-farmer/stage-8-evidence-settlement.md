# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that nightly execution holds, or is it cosmetic?

**Verdict: Not verifiable at runtime; source-verified for structure.** Runtime **not re-probed** (no dispatcher probe authorized; bash not used).

| Trace field | Evidence |
|---|---|
| Tool/schema | n/a |
| Registration/availability | all paths live from `createSchedulerSystem` and the operations tool group |
| Handler | `runNightAutomations`, `applyAutomationEffect` |
| Engine mutation | real inventory/herd/soil/ledger changes |
| Scheduler/Night caller | `scheduler/index.ts:2100-2320` |
| Persisted state/invariants | assets, rules, condition, `lastAutomationNight`, notices |
| Observation/alert | `AUTOMATION_EXECUTED` notices; rules not observable (stage 1) |
| Ledger/NAV | capital, maintenance, labour, energy, fuel |
| Source symbol | `src/farmbench/engine/automation.ts#runNightAutomations` |
| Evidence class | source-verified; runtime not re-probed |

Effects are real state mutations, not notice-only. But no executed fixed-seed year was available to confirm that a registered rule fires on the expected Night and that the resulting asset effect changes a decision, so the end-to-end claim is unverified.
