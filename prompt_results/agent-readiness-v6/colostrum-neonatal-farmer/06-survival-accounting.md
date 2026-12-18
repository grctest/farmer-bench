# Stage 6 — Survival accounting (births, coverage, mortality, head/value, weaning)

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✓ — **fully functional**, with the caveat that coverage arithmetic is polluted on retry (CN-G, see stage 2). Claims **source-verified**.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `get_herd_status` (read), `manage_livestock action=inspect/colostrum/wean`, `sell_product` (weaned calves/lambs via catalog product ids). No separate survival-accounting tool. |
| Exact schema | `get_herd_status` declares `herd_id`, `detail`, `cursor`, `limit`; `manage_livestock` declares `action` plus per-action keys via generated fallback (`input-schema-fallbacks.ts#fallbackArgKeysFor`). |
| Registration / availability | `get_herd_status` always visible; `sell_product` is in `LIVESTOCK_ONLY_TOOLS` but also exposed for processed/value-added inventory (`registry.ts#availableToolsForState` lines 1041–1078). |
| Handler / engine mutation | Birth: `recordHerdBirth` sets `newborns = round(litres/COLOSTRUM_LITRES_PER_CALF)`, `reserveL += litres`, annual reset via `resetColostrumForYear`. Coverage: `colostrumMortalityInputs` returns `neonatalCover = clamp(calvesFed/newborns)`, `newbornShare = clamp(newborns/max(1,head))` (`livestock-nutrition.ts` lines 406–421). Mortality: `livestock-tick-helpers.ts` lines 330–334 computes `neonatalMortality = newbornShare*(1-neonatalCover)*0.02`; `settleMortality` (lines 387–481) folds it into `extraMortalityRate`, converts to integer `mortalityHeadLost` with carried `mortalityDebt`. |
| Scheduler / Night caller | `advanceHerdForTick` runs the aggregate/dam neonatal leg at lines 1284–1301 (`damDiseaseNeonatal`) and calls `settleMortality` on Night. `livestock-tick.ts` lines 1827–1897 apply birth gain after losses and stamp exactly one movement row. |
| Persisted state & invariants | `newbornHead` expires on the newborn's own clock (`livestock-tick.ts` lines 1835–1847); colostrum/mineral shapes bounded (`invariants-livestock.ts`); head/value write-downs through `livestock-value.ts#removeHeadAndValue`, `#applyMortalityWriteDown`, `#livestockWriteOffEntries`. |
| Observation / alert | `get_herd_status` publishes colostrum and withdrawal; `colostrum:window` and `withdrawal` alerts; `get_food_safety_status` publishes countdowns and lot holds (`lat.md/tool-catalog.md`, `committed-artifact`). |
| Ledger / NAV | Mortality/deaths write off book value once (`livestock-value.ts#applyMortalityWriteDown`); birth adds head and value through the shared head/value authority. Weaned premium travels via `weanedPremiumCents` in inventory and is consumed proportionally on sale (`livestock-sale-gate.ts` lines 487–493; CN-F resolved). |
| Exact source symbols | `livestock-nutrition.ts#colostrumMortalityInputs`, `#recordHerdBirth`, `#resetColostrumForYear`; `livestock-tick-helpers.ts#settleMortality`, lines 330–334; `livestock-tick.ts` 1284–1301, 1827–1897; `livestock-value.ts#removeHeadAndValue`, `#applyMortalityWriteDown`, `#weanedHerdNavCents`, `#liveWeanedHead`; `livestock-growth.ts#weanEligibility`, `#weanedSaleProductId`. |
| Evidence class | `source-verified` |

## Evidence matrix

| Material claim | Evidence class | Source | Result |
|---|---|---|---|
| Births recorded once and only on real calving | source-verified | `recordHerdBirth` caller in `advanceHerdForTick`; `advanceGestation` authority | Confirmed |
| Colostrum coverage changes neonatal mortality | source-verified | `colostrumMortalityInputs` → `settleMortality` line 461 | Confirmed |
| Head/value write-downs are one-writer | source-verified | `livestock-value.ts#removeHeadAndValue` | Confirmed |
| Weaned-head accounting feeds sale/NAV | source-verified | `livestock-sale-gate.ts` 487–493; CN-F | Confirmed (resolved) |
| A second birth cycle/durability | source-verified | `resetColostrumForYear` clears coverage on year rollover; not runtime-probed | Structurally supported; runtime not re-probed |

## Stage verdict

Fully functional at the source level. Runtime durability across a second cycle is structurally supported but **not runtime-probed**.
