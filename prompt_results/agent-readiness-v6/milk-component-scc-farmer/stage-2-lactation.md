# Stage 2 — Lactation (milk-quality farmer)

**Stage verdict: Fully functional.** Daily milk, milking frequency, 305-day lactation, dry-off economics and automatic dry cows are live with a parlor/robotic-milker prerequisite.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Daily milk and curve | `dailyMilkKg:62`, `lactationCurveFraction:51` (`engine/dairy-operations.ts`) | source-verified | pass |
| Dry-off timing/economics, auto dry cows | `shouldDryOff:539`, `dryOffEconomics:828`, `rebreedingStatus:789`; `advanceHerdForTick` | source-verified | pass |
| Milking-parlor/robotic prerequisite | `manageLivestockHusbandry` `tools/livestock/registry-livestock-husbandry.ts:74` | source-verified | pass |

## Complete trace

- **Public tools:** `manage_livestock action=collect` (`registry-livestock.ts:161`), `manage_dairy`, `husbandry_task` (`registry-livestock-husbandry.ts:74`).
- **Registration / availability:** `livestockToolEntries:81`; `availableToolsForState:715`; parlor/robotic gate in handler.
- **Handler → engine:** collect → `dailyMilkKg:62`, `milkComponentPricing:727`; tick → `dairyTankTick:343`.
- **Scheduler / Night caller:** `advanceHerdForTick`, Night dairy pass.
- **Persisted state / invariants:** lactation day, productUnits, tank temp; `assertLivestock`.
- **Observation / alert:** dry-off due hints.
- **Ledger / NAV:** milk value posts at sale.
- **Repeatability:** repeat collect/sale cycles.

No open finding at this stage.
