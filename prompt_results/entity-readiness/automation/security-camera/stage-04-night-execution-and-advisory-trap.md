# Stage 4 — Night execution and advisory trap (`security_camera`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Night caller is live in standard systems | systems.ts#createStandardSystems, scheduler/index.ts#createSchedulerSystem | source-verified | pass |
| default seed farmbench; context seed forwarded | automation.ts#runNightAutomations (lines 376-383), scheduler/index.ts (lines 1857-1862) | source-verified | pass |
| no asset → no_execution_seam, advisory notice | automation.ts#runNightAutomations (lines 531-545) | source-verified | pass |
| one execution per asset per night | automation.ts#runNightAutomations wornAssets set | source-verified | pass |

## Complete trace

- **Caller chain:** `runTick` → standard `scheduler` system → `createSchedulerSystem.run` → on `completedClock.phase === "night"`, `runNightAutomations(state, completedClock, context.seed)`. [source-verified]
- **Seed:** default `'farmbench' (engine default; standard scheduler passes the run seed)`. [source-verified]
- **Guard:** with no bound serviced asset for `security`, the rule is advisory only (`no_execution_seam`); with a bound asset but no power, `power_unavailable`; an unbound installed asset records `no_enabled_rule`. [source-verified]
- **Execution:** `automation-effects.ts#applyAutomationEffect camera branch (lines 528-538); farm-security.ts#theftDeterrenceFactor (lines 425-456); finance/transfers-night.ts (line 173)` is reached through `executeAutomationAsset` only for a bound, powered, serviced asset; notes are published as `AUTOMATION_EXECUTED` notices. [source-verified]
- **Advisory is not counted as a working loop:** the execution log records `applied:false` and an explicit reason. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
