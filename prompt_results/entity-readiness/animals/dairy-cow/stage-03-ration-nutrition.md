# Stage 3 — Ration and nutrition (TMR)

**Verdict: Mostly functional.** Four TMR components, component-shortfall penalties, heat intake and colostrum are live. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `SPECIES_RATIONS.dairy_cow.required=['tmr-ration']`, substitutes hay/silage/cattle-grain/mineral-mix | `src/farmbench/engine/livestock-ration.ts:89-93` | source-verified |
| `TMR_COMPONENTS` = hay/silage/cattle-grain/mineral-mix | `livestock-ration.ts:97-102` | source-verified |
| `evaluateRation` dairy branch: complete on tmr-ration alone or all four components; multipliers 1/0.75/0.5 | `livestock-ration.ts:239-270` | source-verified |
| 22 kg/day intake, 80 L water, FCR 6.5 | `animals.json:122-123`; `livestock-growth.ts:111-122` | source-verified |
| `COLOSTRUM_WINDOW_DAYS=2` | `src/farmbench/engine/livestock-nutrition.ts:28` | source-verified |

## Full trace

- **Public tool / exact schema.** TMR/feed tools persist fed SKUs and mixed-component list; no completeness label accepted.
- **Handler.** `evaluateRation('dairy_cow', fed, undefined, mixedComponents)` treats a persisted mix missing silage as incomplete even if labelled tmr (`:242-258`).
- **Night caller.** `advanceHerdForTick` applies output multiplier to milk/gain and health.
- **State + invariants.** `feedLot`, reserves, `avgWeightKg`, `conditionScore`; bounded reserves.
- **Observation / alert.** `herdRationStatus` publishes completeness and feed/water cover.
- **Ledger / NAV.** Feed value consumed into herd; milk value flows to NAV.
- **Exact source symbols.** `SPECIES_RATIONS` `livestock-ration.ts:57`; `TMR_COMPONENTS` `:97`; `evaluateRation` `:194`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Missing any TMR component cuts yield and health through `outputMultiplier` (0.75 with substitutes, 0.5 with none). Pass.
- "Overconditioning depresses intake" uses persisted body condition/weight factors in `rationIntakeKgPerHead` (`livestock-cohorts.ts:631-649`). Pass.
