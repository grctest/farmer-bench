# Stage 5 — Health and biosecurity: best and worst

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock action:treat|call_vet|report_disease|colostrum|parturition|assist_birth`, `husbandry_task`, `schedule_health_programme`, `run_herd_diagnostic`. |
| Reachable | PASS | Herd-gated tools; cash/fee checks; no hidden state needed to call `call_vet`. |
| Executed | PASS | Treatment records, disease progression, colostrum, vet fee, withdrawal gate all live. |
| Effective | PARTIAL | Withdrawal genuinely blocks sale; missed colostrum reduces neonatal survival; **authoritative sale gate never returns its advertised `DEADSTOCK_NOT_SALEABLE` code**. |
| Observable / recoverable | PASS | `WITHDRAWAL_BLOCKED`, `HERD_INFECTION`, `DYSTOCIA`, `COLD_STRESS_DANGER` notices; enabling tools named. |
| Settled / durable | PASS | Vet fees post `veterinary`/`cash` entries; `cashCents` from ledger. |
| Repeatable / economical | UNVERIFIED | No probe. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `manage_livestock action:treat` (`product|productId`, `doseMlPerHead`, `doseMgPerKg`, `route`, `durationDays`, `withdrawalTicks`, `vetScriptId`) — `registry-livestock.ts:942-1020`; `call_vet` — `registry-livestock-husbandry.ts:834-893`; `colostrum` (`litres`, `calves`, `litresPerCalf`) — `registry-livestock-followups.ts:789-844`; `assist_birth` (`method`, `operatorId`) — `registry-livestock-husbandry.ts:740-831`. |
| Registration / availability | `manage_livestock`: `available: livestock.length>0`, `prerequisite:'livestock'` — `tools/livestock/livestock.ts:12-21`; `husbandry_task` similarly — `tools/registry/animal-care.ts:219-224`; `schedule_health_programme` etc. in `LIVESTOCK_ONLY_TOOLS` — `tools/registry.ts:485-516`. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`; `validateToolArgs` — `runner/tool-validation.ts:39`. |
| Handler | `treatLivestock` — `registry-livestock-husbandry.ts:942+`; `callVetLivestock` — `:835-893` (8000¢, +10 health, clears disease); `colostrumFollowup` — `registry-livestock-followups.ts:790-844`; `assistBirthLivestock` — `:740-831`. |
| Engine mutation | `recordTreatment` writes bounded `TreatmentRecord` — `engine/livestock-health.ts:33-61`; `withdrawalTicksRemaining` `:64-72`; `checkLivestockSaleAllowed` `:90-134`; `advanceHerdDisease` — `engine/livestock-disease.ts:133`, called nightly in tick — `livestock-tick.ts:751-777`; `herdWelfare` — `engine/livestock-welfare.ts:88`; `giveColostrum` — `engine/livestock-nutrition.ts:403-471` with `COLOSTRUM_WINDOW_DAYS = 2` at `:27`, `COLOSTRUM_LITRES_PER_CALF = 2` at `:25`; `recordHerdBirth` banks 2 L/calf — `:378-400`. |
| Scheduler / Night caller | `createLivestockSystem.run` nightly disease advance — `livestock-tick.ts:751-787`; `dystociaAtCalving` rolled at every natural calving — `:627-659`; `colostrumMortalityInputs` consumed in `settleMortality` — `livestock-tick-helpers.ts:305-309`. |
| Persisted state + invariants | `herd.treatments`, `disease`, `vaccinations`, `colostrum`, `healthPct`, `individual.healthStatus`; invariants — `state/invariants-livestock.ts:77-110,123-162,264-278`; `assertStateInvariants` — `state/invariants.ts:89`. |
| Observation / alert | `DYSTOCIA`, `HERD_INFECTION`, `COLD_STRESS_DANGER` — `livestock-tick.ts:211-236,647-659,765-777`; enabling tool resolution — `livestock-sale-gate.ts#livestockSaleEnablingTool:66-79`; health programme alerts — `engine/herd-health-programme.ts#dueHealthTasks`. |
| Ledger / NAV | Vet visit 8000¢ — `registry-livestock-husbandry.ts:852-880`; AI service fee, pregnancy check 1500¢, assist-birth fee — same file `:400-427`, `:607-615`, `:763-771`; all derive `cashCents` from fresh ledger. |

## Assessment of the prompt's specific questions

- **`recordTreatment` persists and `withdrawalTicksRemaining` blocks sale?** Yes, and the unified gate consumes `checkLivestockSaleAllowed` — `livestock-sale-gate.ts:292-310`. `source-verified`.
- **`advanceHerdDisease` / `herdWelfare` live?** Yes (`livestock-tick.ts:751`, `registry-livestock-sales.ts:610-625`). `source-verified`.
- **Dystocia threatens cow and calf unless assisted?** `dystociaAtCalving` (`livestock-husbandry.ts:452-495`) rolls from sire birth weight vs dam weight; unassisted severe loss can set `calfLost:true` and `damHealthPenalty:10` (`livestock-tick.ts:634-659,1196-1213`). `assist_birth` can intervene with vet/jack fee. `source-verified`.
- **`giveColostrum` within 2 days at 2 L/calf reachable and consequential?** Yes — `colostrumFollowup` → `giveColostrum` → `colostrumStatus.windowOpen`; miss reduces `neonatalCover` → `neonatalMortality` (`livestock-tick-helpers.ts:305-309`). `source-verified`.
- **`callVetLivestock` reachable and settles fee?** Yes — `registry-livestock-husbandry.ts:835-893`. `source-verified`.
- **Diseased/withdrawn animal cannot be rerouted around `livestockSaleGate`?** All identified outlets (`sell_product`, `manage_livestock sell`, `send_to_processing`, `process_livestock`, `animal-care` live-head sale) call `livestockSaleGate`. `source-verified`.

## Findings

- **BC-08 (Medium):** `LIVESTOCK_SALE_GATE_CODES` advertises `DEADSTOCK_NOT_SALEABLE` (`livestock-sale-gate.ts:40-49`) and `livestockSaleEnablingTool` maps it (`:74`), but `livestockSaleGate` itself has **no branch that returns it** (`:236-337`). Deadstock rejection exists only per-handler (`registry-livestock.ts:1546-1567`, `animal-care.ts` scope). A new outlet wiring only the authoritative gate would ship a dead animal. `source-verified`.
- **BC-12 (Medium, cross-stage):** `breedLivestock` accepts caller `sireBirthWeightKg` (`registry-livestock-husbandry.ts:344-356`), letting a caller inflate dystocia risk via `herdWithDamSideWeight` (`livestock-tick.ts:515-532`) rather than using catalog EPDs. `source-verified`.

## Regression scenarios

- Positive: treat with `antibiotic-la` on a beef herd → withdrawal >0 → `sell_product cull-cow` returns `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining` and no cash move; after the ticks elapse the same sale clears. (Proposed.)
- Negative: `give_colostrum` on day 3 after birth → `allowed:false` "no birth inside the colostrum window", state unchanged; `livestockSaleGate` with a dead scoped id currently returns `OK` (BC-08 negative case, should be blocked at the gate). (Proposed.)
