# Stage 3 — Ration and nutrition (TMR)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| TMR authority via `TMR_COMPONENTS` (hay/silage/cattle-grain/mineral-mix) | `engine/livestock-ration.ts:89-101` | source-verified |
| Missing component cuts yield and health via multiplier | `evaluateRation` `livestock-ration.ts:239-269` | source-verified |
| `heatIntakeFactor` depresses 22 kg/day intake | `livestock-ration.ts:800`, `livestock-tick.ts:236` | source-verified |
| 80 L/day water, FCR 6.5 consumed in production math | `catalog/data/animals/animals.json`, `engine/livestock-growth.ts:111-121` | source-verified |
| Calf colostrum through `COLOSTRUM_WINDOW_DAYS` | `engine/livestock-nutrition.ts` | source-verified |

## Full trace

- **Public tool/schema:** `manage_livestock action=feed`; persist-mix composition authoritative over bare lot label.
- **Registration/availability:** feed tools require owned herd + inventory.
- **Handler:** `evaluateRation` dairy branch (`:239-269`) checks `mixedComponents` for all four lines; `assessFeedHazard` handles mold/copper/acidosis (`livestock-ration.ts:313`).
- **Engine mutation:** intake multiplier → milk yield and health at tick; colostrum stamp → calf survival.
- **Scheduler/Night:** nightly via `advanceHerdForTick` (`runTick`).
- **Persisted state/invariants:** feed reserves, mix composition, calf health; `state/invariants.ts:104`.
- **Observation/alert:** feed-gap and heat alerts in `observe-alerts.ts`.
- **Ledger/NAV:** purchased TMR debits cash; yield raises herd/milk value.
- **Exact symbols:** `SPECIES_RATIONS` `livestock-ration.ts:57/:89`; `TMR_COMPONENTS` `:97`; `evaluateRation` `:194`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

All four TMR lines required, missing cuts yield/health (pass). Heat intake live (pass). Water/FCR consumed (pass). Colostrum window live (pass). Overconditioning intake depression at source (pass).
