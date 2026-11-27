# Step 4 — Domain specificity (units, authority, status)

For physics, money, units and rule constants, the Sync line must state the unit and whether the value is calibrated, frozen comparability data, or provisional. Source-verified review of the prompt's named targets:

| Symbol | Current source | Unit / status that must appear in Sync |
|---|---|---|
| `core/money.ts#Money` (:14) | Already states branded integer cents and safe-integer sync | cents; safe-integer range. **Already compliant — leave as-is.** |
| `core/units.ts` `CANONICAL_UNITS`, `BUSHEL_WEIGHT_POUNDS` | `lat.md/core-primitives.md:29-31` documents lb/bu, 0.45359237 kg/lb, 4046.8564224 m²/acre | mass in pounds per bushel; exact conversion factor; authority table. |
| `core/calendar.ts#DAYS_PER_CROP_YEAR` (:12) | `365`; JSDoc at :8 references `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` | days; frozen — changing it invalidates golden hashes. |
| `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (:26) | 16 named slots; comment at :20-25 states owner/sync | ordinal slots; frozen hash/comparability order. **Already compliant.** |
| `engine/run-config.ts#parseRulesetId` (:98) | accepts `standard`/`realism_v1` | enum authority; unknown ruleset fails closed. No physical unit. |
| `engine/clock.ts#PHASE_WINDOWS` (:20) | `maxRounds` 5/4/4/…; hour windows 6-12, 12-17, 17-21, 21-6 | hours (startHour/endHour) and **rounds** (maxRounds) are different units; comment says only "phase windows and provisional action budgets". |
| `engine/finance-system.ts#createFinanceSystem` | order of night subsystems is hash order | ordinal settlement order; frozen. |
| `engine/observe.ts#buildObservation` | sorts by code units via `compareCodeUnits` | UTF-16 code-unit order; not locale. |
| `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` (:31) | closed canonical set | string codes; stable protocol set — never re-inline. |
| `core/errors.ts#ERROR_CODES` (:22) | 39 closed codes with Purpose/Owner/Sync at :14-19 | string codes; one message per code in `ERROR_MESSAGES`. **Already compliant.** |

## Findings

1. **High** — `PHASE_WINDOWS` (`engine/clock.ts:20`) mixes hours and round budgets but its comment names neither unit nor authority. Proposed Sync: "startHour/endHour are local clock hours in [0,24); maxRounds is a dispatcher round budget, not hours; keep in lockstep with `maxRoundsForPhase` and the round-limit tests."
2. **Medium** — `engine/apiary-quality.ts:102` `droughtDesiccationFactor` comment states "(0.3..1)" but not that the factor is dimensionless and calibrated/provisional; add explicit status from `lat.md/catalog-domains.md` before treating it as truth.
3. **Medium** — `catalog/provisional.ts:26` `provisional` has no provenance warning at all; its enrichment in step 2 must say that tagged values stay `estimate`/`low` and keep their provenance block (`CONTRIBUTING.md:62-64`).
4. **Info** — the frozen constants `DAYS_PER_CROP_YEAR`, `CANONICAL_SYSTEM_ORDER`, `ERROR_CODES`, `CANONICAL_TOOL_ERROR_CODES` and `Money` already carry adequate units/status; do not edit them.
