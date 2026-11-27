# Stage 2 — Housing and siting

**Verdict: Mostly functional.** Yard siting is persisted and read by welfare and guardian efficacy; the "no housing cap" premise is stale. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP = 4` (cap **exists**) | `src/farmbench/engine/livestock-constants.ts:10`, `:50-59` | source-verified |
| Working-dog yard siting persisted | `src/farmbench/engine/state/herd-state.ts` (`yardSiting`) | source-verified |
| Welfare reads yard security/shelter/water | `src/farmbench/engine/livestock-welfare.ts:175-188` | source-verified |
| Guardian efficacy fails closed on bad siting | `src/farmbench/engine/species-husbandry.ts:410-416` | source-verified |

## Full trace

- **Public tool / exact schema.** `housing:'yard'`, optional `housingId` at buy; yard siting set through the species-husbandry/seam tools.
- **Handler / engine mutation.** Buy rejects a fifth dog before structure checks; `herdWelfare` subtracts care points for unsecured/unshaded/waterless yards; `guardianWalkReduction` returns 0 for bad siting.
- **Night caller.** `advancePredationNight` recomputes risk with the failed-closed reduction.
- **State + invariants.** `herd.yardSiting`, housing rows; invariants bound head.
- **Observation / alert.** `speciesChoreAlerts` (`species-husbandry.ts:473-479`) names the missing yard requirements and enabling tool.
- **Ledger / NAV.** Yard capital counted once in structures.
- **Exact source symbols.** `HERD_HOUSING_CAPS` `livestock-constants.ts:50`; `guardianWalkReduction` `species-husbandry.ts:387`; `herdWelfare` `livestock-welfare.ts:88`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- GD-03: the prompt's "deliberately no housing cap" is refuted; the cap is safe (no unlimited cap, no crash) and shared across buy/tick/welfare/guardian assignment.
- Outdoor exposure is read, not assumed indoor. Pass.
