# Stage 4 - Premium helper

Find live callers of `certificationPremiumPct`; does it multiply a settled price?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Definition | highest eligible premium for a crop | `src/farmbench/engine/certifications.ts:223-266` |
| Sale resolver caller | `certificationPremiumPct(...)` twice | `src/farmbench/engine/certifications.ts:1026`, `:1041` |
| Livestock product application | `(1 + certificationPremiumPct / 100)` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109` |
| Specialty contract | `payableCents * (1 + premium/100)` | `src/farmbench/tools/registry/markets-specialty.ts:1773` |
| Elevator ticket | `price * (1 + premium/100)` | `src/farmbench/tools/registry/logistics.ts:1827` |
| Spot sale | `(1 + certificationPremiumPct / 100)` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:671` |

## Trace

The helper has multiple live callers and its output is multiplied into settled prices in five
outlets (livestock product sale, specialty contract, elevator ticket, spot sale, and the forage
sale at `markets.ts:798`). It is not advisory.

## Verdict

Fully functional.
