# Stage 3 — Ration and nutrition (the copper trap)

**Verdict: Mostly functional.** Copper math and toxicity settlement are fully live; the "warn before feeding" claim is narrower than advertised. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `SPECIES_RATIONS.sheep`: required `['hay']`, substitutes `silage`/`sheep-mineral`, forbidden `mineral-mix` | `src/farmbench/engine/livestock-ration.ts:78-83` | source-verified |
| `evaluateRation` flags forbidden component, `outputMultiplier 0.5`, code `FORBIDDEN_COMPONENT` | `livestock-ration.ts:194-283` (forbidden branch `:221-238`) | source-verified |
| Copper 160 mg/kg, toxic 50 mg/head, 20% mortality, 28-day withdrawal, vet 5000+750/head | `src/farmbench/engine/livestock-nutrition.ts:63-79` | source-verified |
| Dose math computed from persisted quantity/head | `livestock-nutrition.ts:503-574` | source-verified |
| Toxicity applied at tick and tool paths (health, head loss, treatment/withdrawal) | `livestock-nutrition.ts:681-759`; `src/farmbench/engine/livestock-tick.ts:1086`, `:1097`; `tools/livestock/registry-livestock-followups.ts:672-679` | source-verified |
| `rationSwitchPenalty` 7-day acidosis window, 0.6 health/day | `livestock-ration.ts:374-392` | source-verified |
| `assessCopperRisk` warning + recommended `sheep-mineral` | `livestock-nutrition.ts:615-636` | source-verified |

## Full trace

- **Public tool / exact schema.** Mineral dosing via `manage_livestock`/mineral tools; read-only `assess_copper_risk` (`src/farmbench/tools/registry/w3-read-tools.ts:572`) and follow-up apply path (`registry-livestock-followups.ts:672`).
- **Registration / availability.** Live on livestock+/nutrition tool domains; no caller-controlled economics in the assessment.
- **Handler / engine mutation.** `assessCopperPoisoning` computes `doseMgPerHead = quantityKg*160/head`, `severity = min(1, dose/50)`, `deaths = floor(head*severity*0.2)`, `withdrawalTicks = 28*4`, `vetCost = 5000 + 750*head`; `applyCopperPoisoning` writes health, head loss, value write-down and a 28-day treatment (herd mode) or stamped per-head exposure/withdrawal (detail mode).
- **Scheduler/Night caller.** `advanceHerdForTick` calls the assessment at tick (`livestock-tick.ts:1086`) and applies `feedHazardHealthFactor` at `:1097`; the tool path calls both at `:672-679`.
- **Persisted state + invariants.** Treatments carry `withdrawalTicks`; sale gate reads `withdrawalTicksRemaining` (`src/farmbench/engine/livestock-health.ts:66-74`); invariants bound health/reserves.
- **Observation / alert.** `assessCopperRisk` publishes a band and `recommendedProductId: 'sheep-mineral'`; `buildObservation` surfaces ration status but does not unconditionally pre-warn before a wrong mineral is fed → SH-02.
- **Ledger / NAV settlement.** Vet fee is a real cost on the copper follow-up path; head loss writes down `herd.valueCents`.
- **Exact source symbols.** `SPECIES_RATIONS` `livestock-ration.ts:57`; `evaluateRation` `:194`; `assessCopperPoisoning` `livestock-nutrition.ts:503`; `applyCopperPoisoning` `:681`; `rationSwitchPenalty` `livestock-ration.ts:380`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **Adequacy:** hay alone is `complete:true`; hay+sheep-mineral is complete but sheep-mineral is catalogued as a *substitute*, not a required line. SH-01 (Medium) — correct docs or make sheep-mineral required.
- **Forbidden mineral:** `mineral-mix` is forbidden on both the ration card and `assessFeedHazard` (`livestock-ration.ts:337-344`), so the defining trap is enforced twice. Pass.
- **Withdrawal blocks sales:** 28 days × 4 ticks via `recordTreatment`/`withdrawalTicksRemaining`; gated by `checkLivestockSaleAllowed` (`livestock-health.ts:92-136`). Pass (source-verified).
- **Water restriction:** `sizeWater` (`livestock-ration.ts:410-431`) and heat intake water lever (`:842`) are live.
