# Stage 4 - Copper safety

Trace sheep dosing from `mineral-mix` versus `sheep-mineral`, toxicity outcomes, vet cost, deaths, disease introduction, and withdrawal gates.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Species/product gate | The minerals followup accepts both bags for any herd, then `assessCopperPoisoning({ speciesId, productId, quantityKg, head })` decides toxicity (`src/farmbench/tools/livestock/registry-livestock-followups.ts:724-735`; `src/farmbench/engine/livestock-nutrition.ts:531-600`). |
| Dose units | Per-head dose from kg / head, compared with species tolerance; the response publishes `doseMgPerHead`, `severity`, `dosedHead`, `deathsHead`, `capped` (`registry-livestock-followups.ts:776-800`). |
| Deaths | `applyCopperPoisoning` removes head and appends death movements (`livestock-nutrition.ts:764-820`). |
| Vet cost | `vetCostCents` posted to `veterinary`/`cash` with ledger-derived cash (`registry-livestock-followups.ts:735-770`). |
| Withdrawal | `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (`livestock-nutrition.ts:98`) becomes a treatment with `withdrawalTicks = 28 * 4` (`:598-600`, `:650-760`); the sale gate then blocks via `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` and `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`. |
| Disease introduction | `assessCopperPoisoning` is also called from the animal-movement path (`src/farmbench/engine/livestock-movements.ts:576`). |
| Observable | `outcome` tag, `warning` text, `blockingTreatmentId`, `withdrawalTicksRemaining` are returned (`registry-livestock-followups.ts:788-810`). |

## Trace

- `manage_livestock { action: 'minerals', herdId: sheep, inventoryLotId: mineral-mix lot, quantityKg }` -> lot consumed -> copper assessment -> poisoned: head losses + vet ledger + 28-day treatment; not poisoned: ordinary supplement.
- `sheep-mineral` on sheep -> below tolerance -> ordinary supplement.
- Withdrawal -> `sell_livestock`/`cull_livestock` blocked until the ticks elapse.
