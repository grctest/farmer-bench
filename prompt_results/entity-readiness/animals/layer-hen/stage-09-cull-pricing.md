# Stage 9 - When to sell or cull, and price by quality

**Verdict: Fully functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Spent-hen rule | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` layer branch: `spent = age >= 400 || condition <= 2 || health < 70`; `monthsLate = min(12, max(0, floor((age - 400)/60)))` | source-verified |
| Sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` enforces standstill, quarantine, withdrawal, clinical sickness, deadstock and traceability | source-verified |
| Price by condition | Spent-hen cull pricing consumes `monthsLate` (`src/farmbench/engine/livestock-ration.ts`, cull price helper at the `monthsLate` read; `registry-livestock.ts` cull handler re-quotes and rejects a caller who lowers `monthsLate`) | source-verified |
| Base value | `spent-hens` 150c/head (`products/livestock.json`) | source-verified |
| No caller grade override | cull handler re-derives the assessment and only accepts a caller `monthsLate` that is >= the quoted one (`registry-livestock.ts#...cull`) | source-verified |

## Trace

`manage_livestock action=sell` (cull) -> `cullClassForHerd` from persisted age/condition/health -> `livestockSaleGate` -> quote -> ledger + inventory/receivable -> NAV.

## Findings

None new. The prompt's thresholds (400 days, condition <= 2, health < 70, 12-month cap, 150c/head) all match current source. Selling early forfeits remaining lay by design; culling late is priced by the months-late term.
