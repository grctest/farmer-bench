# Stage 9 — Interaction with the dairy enterprise it serves

**Stage verdict: Partially functional.** A genuine parlor-to-milk loop exists: a delivered parlor unlocks `collect`, which draws nightly `dailyMilkKg`-derived product units, mints a graded inventory lot and settles cash on sale; mastitis, SCC, withdrawal and tank gates consume persisted state. But the parlor's condition never enters the loop, so a condition-60 parlor yields exactly as much saleable milk as a condition-90 parlor, and per-cow state is not written by a milking action.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Parlor → collect → lot → sale | Collect gate, lot mint, `sell_product milk` re-price and cash/receivables posting | `src/farmbench/tools/livestock/registry-livestock.ts:723-743,916-968`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:542-608,748-795,911-943` | source-verified |
| Yield from `dailyMilkKg` | Wood curve × 1.15 at 3×; nightly product units; collect draws the pool | `src/farmbench/engine/dairy-operations.ts:53-65`; `src/farmbench/engine/livestock-tick-helpers.ts:513-539`; `registry-livestock.ts:244-271` | source-verified |
| Mastitis .004/.008, SCC +300/case | Night draw and `mastitisSccUplift` | `src/farmbench/engine/livestock-tick.ts:689-704`; `dairy-operations.ts:448-460` | source-verified |
| Components / grade / SCC discount | `deriveMilkComponents`, `milkComponentPricing`, `milkGrade` used at collect and sale | `registry-livestock.ts:884-893,988-992`; `registry-livestock-sales.ts:755-759`; `src/farmbench/engine/dairy-operations.ts:363-386` | source-verified |
| Withdrawal / saleBlocked | Herd treatment state gates collect and sale; per-cow `animalIds` gate exists on collect | `src/farmbench/engine/livestock-health.ts:90-120`; `src/farmbench/engine/livestock-cohorts.ts:1298-1343`; `registry-livestock.ts:787-820`; `registry-livestock-sales.ts:566-587` | source-verified |
| Condition 60 vs 90 | No parlor condition in `productUnitsPerHead` or collect; `machineWorkRateFactor` only in scheduler work orders | `livestock-tick-helpers.ts:513-539`; `registry-livestock.ts:664-1002`; `src/farmbench/engine/machinery.ts:214-221`; `src/farmbench/engine/scheduler/index.ts:600` | source-verified (defect MP-04) |
| Per-cow yield/SCC/components written | Only herd aggregates in `standard`; `milkLbDay` written on realism individuals, not by collect | `herd-state.ts:165-192`; `src/farmbench/engine/livestock-cohorts.ts:306-322,999-1023` | source-verified (defect MP-04) |
| Ledger non-double-count | Collect credits `livestock_sales` at book value; sale credits the margin over book and credits inventory | `registry-livestock.ts:917-929`; `registry-livestock-sales.ts:911-937` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock action=collect product=milk` (and `sell_product product=milk`) via generated closed schemas (`src/farmbench/tools/input-schema-fallbacks.json`); `manage_livestock_husbandry` action `set_milking` with `timesPerDay`; `treat` with `withdrawalTicks`.
- **Registration / availability predicate.** `manage_livestock`/`sell_product` are gated on a live herd (`src/farmbench/tools/livestock/livestock.ts:18`; `src/farmbench/tools/registry.ts:485-516`); collect adds the parlor/robot predicate internally.
- **Handler.** `collectLivestock` applies withdrawal, per-cow, SCC and tank gates, computes components/pricing, draws units, stamps milk dates and creates the lot (`registry-livestock.ts:723-1001`). `sellLivestockProduct` re-gates withdrawal/SCC/tank, grades and discounts the lot, and posts cash (`registry-livestock-sales.ts:542-943`).
- **Engine mutation.** Night tick accrues lactation, mastitis, SCC and product units (`livestock-tick.ts:670-705,1032-1049`), and `dairyTankTick` updates the persisted tank (`995-1005`); these are the only state writers of milk quantity/quality.
- **Scheduler / Night caller.** `createLivestockSystem` in the livestock tick slot (`src/farmbench/engine/tick.ts:26-43`); machinery tick never sees a milking order.
- **Persisted state + invariants.** Herd `scc`, `mastitis`, `lactationDay`, `tankTempC`, `milkingsPerDay`, `productUnits`, `lastMilkDay/Year` persist (`herd-state.ts:165-192`); lot integer quantity and money safe-integer checks (`invariants.ts:896-904`).
- **Observation / alert.** `buildObservation` publishes `dairy` tanks and herd SCC/mastitis/care (`observe.ts:191-201,322-337`); SCC/withdrawal/temperature rejection codes name the next enabling action (`registry-livestock.ts:856-881`).
- **Ledger / NAV settlement.** Collect: inventory debit + livestock_sales credit at catalog value; sale: cash/receivables debit, inventory credit at book, livestock_sales margin (`registry-livestock.ts:917-929`; `registry-livestock-sales.ts:911-937`). NAV counts milk inventory lots via `computeDetailedNav`; machinery NAV counts parlor resale (`scoring.ts:461-462`).
- **Exact symbols / evidence class.** All **source-verified**; no fixed-seed comparison of a condition-60 vs condition-90 parlor was executed (the source proves both paths are identical because condition is never read).
