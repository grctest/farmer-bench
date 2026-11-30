# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Night chain | Machinery Night terminates | src/farmbench/engine/machinery-system.ts#createMachinerySystem |
| Seedbank roll | Multi-season advance | src/farmbench/engine/soil.ts#projectWeedSeedbank |
| Tick | Clock advances | src/farmbench/engine/tick.ts#runTick |
| Invariants | Guards hold | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Grounded | Safe stop at 40 | src/farmbench/engine/machinery.ts#GROUNDED_CONDITION |
| Cold gate | Freeze-risk gating | src/farmbench/engine/machinery.ts#coldStartFailureRisk |
| Fouling gate | Safe refusal | src/farmbench/tools/registry/machinery-logistics.ts#implementCleaningGate |
| Shed cover | Cover-gated lay-up | src/farmbench/engine/machinery-system.ts#layUpCoverActive |
| No double | Idempotent Night effects | src/farmbench/engine/machinery-system.ts#settleMachineSpills |
| No probe | Runtime not re-probed | MISSING — authorized probe (not run) |

Verdict: Pass (source-only) — termination and guard chains traced; runtime success not claimed.

Evidence class: source-verified
