# Stage 3 — Water demand

**Design intent.** `lat.md/land-water.md#Water operations` and `lat.md/nutrient-herd-detail.md#Reserves and mortality` define per-head water demand, freeze exposure and shortage mortality.

**Exposed / reachable / functional.** `herdSufficiency` computes `waterNeedPerHead = (dailyWaterLPerHead / 4) * (drought ? 1.5 : 1)` (`src/farmbench/engine/livestock-tick-helpers.ts:319`), fed by `drought` from the event flag (`livestock-tick.ts:910-911`). `updateLivestock` (`livestock.ts:212-253`) computes water sufficiency from `waterReserveL`, applies `shortfallMortalityRate` of 0.035 per unit water shortfall (`:241-245`) and debits the reserve (`:227, 238`). So a declared drought genuinely drains water faster and can kill head. Water-quality/freeze handling is separate (`waterFreezeFraction` in `thermalReserveForHerd`, `livestock-tick.ts:225-233`).

**Broken / missing (economic bite).** `manage_livestock action=water` adds `quantityL` to `waterReserveL` **with no ledger posting or water price** (`tools/livestock/registry-livestock.ts:1154-1156`). An agent with available rounds can refill reserves for free, so the drought water multiplier has no cash consequence — only an action-budget cost. The schema now exposes `quantityL` (via `COMMON_TOOL_ARG_KEYS`/`V3_HANDLER_ARG_KEYS`), so the top-up is expressible. No per-herd `waterDemandMultiplier` readout tells the agent demand has risen.

**Fix.** Price water deliveries through `buy_water`/a priced `manage_livestock action=water` ledger entry or a per-litre pump cost from `water-rights.ts#irrigationEnergyCostCents`, and publish `waterDemandMultiplier` plus projected `waterDaysRemaining` under drought in observation.
