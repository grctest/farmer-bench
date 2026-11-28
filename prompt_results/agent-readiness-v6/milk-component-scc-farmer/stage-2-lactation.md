# Stage 2 — Lactation (Fully functional)

Daily milk, milking frequency, 305-day lactation, dry-off economics and automatic dry cows are live in the tick and handler.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `dailyMilkKg:62`, `lactationCurveFraction:51`, `shouldDryOff:539`, `dryOffEconomics:828`, `rebreedingStatus:789` (`engine/dairy-operations.ts`) |
| Executed | Pass | source-verified | `advanceHerdForTick` (`engine/livestock-tick.ts`) runs daily milk/dry-off; manual dry-off via `manageLivestockHusbandry` |
| Effective | Pass | source-verified | parlor/robotic-milker prerequisite enforced at collect; dry-off changes `lactationDay` and value |

## Trace

`dailyMilkKg` multiplies a base by `lactationCurveFraction` and `milkingsPerDay`; `shouldDryOff` and `dryOffEconomics` decide timing; `rebreedingStatus` tracks the dry period. Manual and automatic dry-off share the engine helpers. No gap found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Lactation helpers live | source-verified | `dairy-operations.ts:51,62,539,828,789` |
| Tick caller | source-verified | `engine/livestock-tick.ts#advanceHerdForTick` |

No open finding. No runtime probe.
