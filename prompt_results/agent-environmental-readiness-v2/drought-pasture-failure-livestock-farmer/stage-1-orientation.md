# Stage 1 — Orientation

**Question:** does the agent see the drought, water demand, pasture state and feed/water cover before mortality?

**Design intent:** `lat.md/events-markets.md#Events` stages hazards; `lat.md/nutrient-herd-detail.md#Reserves and mortality` says `reserveQualityReport` emits low-cover alerts from the same shares that drive mortality.

**Source-verified surfaces (no runtime probe run):**
- `src/farmbench/engine/observe.ts:911-916` declares `predationRiskBand`, `droughtForageFactor`, `coverDaysRemaining`, `processorPickupRisk`, `flyRiskBand` on herd observations.
- `src/farmbench/engine/observe-views.ts:2213-2215` sets `droughtForageFactor = droughtForageFactor(climateRegime?.kind === 'drought')`; `:2230` sets `coverDaysRemaining = forageCoverDays(state)`.
- `src/farmbench/engine/observe-alerts.ts:2008-2054` derives a state-wide `droughtSeverity` and applies it to water-source availability/flow projections (`availabilityFactor`, `reliableFlowLpm`).
- `get_events` (registry/events.ts) exposes staged events; `get_water_status`/`get_climate` expose regime and water truth.

**Assessment:** Partially exposed and **internally inconsistent**. The per-herd `droughtForageFactor` is derived solely from the climate regime, while the livestock tick reads `isEventActive(state.events, 'drought')` (`livestock.ts:354`). A declared drought event under a neutral regime therefore shows `droughtForageFactor = 1` in the observation while the herd pays 1.5× water demand and 0.1× pasture growth. This is the highest-priority fix (F1).

**Fix:** derive the observed factor from the same predicate as settlement: `isEventActive(state.events,'drought',clock.ticks) || climateRegime?.kind === 'drought'`, matching `forage.ts:592-594` and `bees.ts:908-918`.
