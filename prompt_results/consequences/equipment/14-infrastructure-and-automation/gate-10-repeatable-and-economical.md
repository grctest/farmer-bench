# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Night automation | Night runner terminates | src/farmbench/engine/automation.ts#runNightAutomations |
| Power Night | Power Night terminates | src/farmbench/engine/power-system.ts#advancePowerNight |
| Predation Night | Predation Night terminates | src/farmbench/engine/predation.ts#advancePredationNight |
| Tick | Clock advances | src/farmbench/engine/tick.ts#runTick |
| Invariants | Guards hold | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Shed mode | Fail-safe skip_all | src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE |
| Backup gate | Load-within-backup check | src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup |
| Generator gate | Usability gate | src/farmbench/engine/power-system.ts#generatorUsable |
| Advanced tools | Public tool surface | src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries |
| No probe | Runtime not re-probed | MISSING — authorized probe (not run) |

Verdict: Pass (source-only) — termination and guard chains traced; runtime success not claimed.

Evidence class: source-verified
