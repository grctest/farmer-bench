# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Night chain | Machinery Night terminates | src/farmbench/engine/machinery-system.ts#createMachinerySystem |
| Tick | RunTick advances clock | src/farmbench/engine/tick.ts#runTick |
| Invariants | State invariants hold | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Failed gating | Failed assets gate work safely | src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT |
| Grounded machines | Grounded at condition 40 | src/farmbench/engine/machinery.ts#GROUNDED_CONDITION |
| Reserve floor | Below-floor work gating | src/farmbench/engine/machinery.ts#FUEL_TANK_RESERVE_L |
| Skip-all shed | Fail-safe shed mode | src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE |
| Generator gate | Usability gate | src/farmbench/engine/power-system.ts#generatorUsable |
| Firewall idem | No double-post on retry | src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup |
| No probe | Runtime not re-probed this audit | MISSING — authorized probe (not run) |

Verdict: Pass (source-only) — termination and guard chains are traced; runtime success is not claimed.

Evidence class: source-verified
