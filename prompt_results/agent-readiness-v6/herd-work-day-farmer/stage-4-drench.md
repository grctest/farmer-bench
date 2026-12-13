# Stage 4 - Drench decisions

Goal: `manage_herd_work action=drench` with `sessionId`, `product`, optional `fecEpg`/`daysSinceFec`; trace derived FEC, caller overrides, `drenchEfficacy`, compounding resistance, `recordTreatment`, withdrawal ticks, product gates and session completion.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `tools/registry/herd-work.ts:176-222`; action is a mutating herd-work action requiring a stock operator (`:79-126`) | source-verified |
| Derived FEC | `derivedFec` (`tools/registry/herd-work.ts:25-76`) reads `herd.parasiteProgramme` FEC first, else the newest complete `fec` health-programme task (`result*1500`); none -> `PRECONDITION_FAILED` naming `run_herd_diagnostic` (`:191-201`) | source-verified |
| Caller FEC ignored | supplied `fecEpg`/`daysSinceFec` are echoed as `ignoredArgs` (`:180-190`, `:215`) | source-verified |
| Session / kind / repeat | `runDrenchDecision` (`src/farmbench/engine/herd-work.ts:474-493`) `NOT_FOUND`, `WRONG_SPECIES`, `ALREADY_CONTAINED` | source-verified |
| Due and capacity | `herdWorkCompletionGate` (`:231-243`) | source-verified |
| Product gate | non-empty product and a `TREATMENT_PRODUCT_RULES` row required (`herd-work.ts:494-501`); species mismatch -> `PRODUCT_SPECIES_MISMATCH` (`:502-504`); rules table `src/farmbench/engine/livestock-husbandry.ts:1048-1078` | source-verified |
| Efficacy authority | `drenchEfficacy` (`livestock-husbandry.ts:948-989`): FEC-targeted rotated 0.95; same product repeated 0.45 (0.6 with refugia); blind rotated 0.6 | source-verified |
| Resistance input | `drenchEfficacy` input type has no resistance field (`livestock-husbandry.ts:948-954`) | source-verified |
| Resistance write | `runDrenchDecision` computes and persists `nextResistance` (`:505-530`, `:550-557`), bounded 0..1 by `invariants-extra.ts:1067-1071` | source-verified |
| Resistance read | status publishes it (`tools/registry/herd-work.ts:230`) and the result echoes it (`herd-work.ts:580`); no decision reads it | source-verified |
| Treatment / withdrawal | `recordTreatment(herd.id, product, clock.ticks, rule.defaultWithdrawalTicks ?? 56, undefined, sessionId)` (`:537-545`); withdrawal gates every sale through `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Residue disclosure | result lists `RESIDUE_TESTED_PRODUCTS` sorted (`:583`) | source-verified |
| Session completion | stamped complete with the phase key (`:531-536`) | source-verified |

## Trace

Tool -> operator gate -> derived FEC (state) -> product/species gate -> `drenchEfficacy` -> seeded roll -> resistance update + last product -> session completion -> `recordTreatment` -> persisted herd treatments -> sale-gate withdrawal block. Caller FEC cannot bypass the decision. Persisted resistance is a write-only accumulator: it is updated and displayed but never fed back into efficacy (F-HW-03).

## Verdict

Partially functional (source-verified). The session, withdrawal and product gates are live; the resistance mechanic is feedback without effect.
