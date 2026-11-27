# Stage 9 — When to sell or cull, and price by grade

**Verdict: Mostly functional.** State-derived cull class, shared sale gate and no grade/price override. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `cullClassForHerd` swine → `aged_sow` at 900 d, low condition/health, or open past replacement floor | `src/farmbench/engine/livestock-cohorts.ts:1424-1467` | source-verified |
| Replacement 0.4 and interval 160 derive `openFloorDays` | `livestock-cohorts.ts:1427-1436` | source-verified |
| Every outlet uses `livestockSaleGate` | `livestock-sale-gate.ts:274`; callers `registry-livestock.ts:1265/:2090`, `registry-livestock-sales.ts:319`, `registry/animal-care.ts:1110`, `registry/markets.ts:1118` | source-verified |
| Quarantine/withdrawal/standstill/deadstock blocks | `livestock-cohorts.ts:1493-1639` | source-verified |

## Full trace

- **Public tool / exact schema.** Spot/processor/contract sale tools; no caller grade or price accepted.
- **Handler / engine mutation.** Gate refuses blocked states; accepted sale removes stock and posts cash once.
- **Night caller.** Night settlement consumes persisted lots.
- **State + invariants.** Age, condition, health, disease, breeding status drive cull class; deadstock code at gate.
- **Observation / alert.** Specific rejection codes and enabling tools.
- **Ledger / NAV.** Graded cash and inventory write-down.
- **Exact source symbols.** `cullClassForHerd` `livestock-cohorts.ts:1383`; `livestockSaleGate` `livestock-sale-gate.ts:274`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 140 kg / 120 d endpoint: `COHORT_MARKET_WEIGHT_KG.swine=140`, `COHORT_DAYS_TO_MARKET.swine=120`, FCR 3 (`livestock-health.ts:173-193`). Pass.
- Aged sow at 900 d with 0.4 replacement is culled by state, not caller label. Pass.
- Cull grade paid distinctly from market pork via `CULL_PRODUCT_BY_SPECIES` and `calfCullGrade`. Pass.
