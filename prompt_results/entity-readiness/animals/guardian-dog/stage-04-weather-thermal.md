# Stage 4 — Weather and thermal conditions

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding GD-04 (generic thermal model).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Thermal path applies via generic `heatIntakeFactor` for yard-housed dog | `engine/livestock-ration.ts:800`, `livestock-tick.ts:236` | source-verified |
| Heat/cold changes health through persisted state, not notice-only | `livestock-tick.ts`, `livestock-welfare.ts:88-133` | source-verified |
| Observation warns of thermal problem before health loss | `engine/observe-alerts.ts` | source-verified |

## Full trace

- **Public tool/schema:** forecast tools + shelter/water husbandry levers.
- **Registration/availability:** weather provider-visible; levers require owned herd.
- **Handler:** `heatIntakeFactor` reads seeded weather; tick applies reserves/health; no species-specific curve.
- **Engine mutation:** health/welfare/feed need change with thermal state.
- **Scheduler/Night:** nightly via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** health, shelter state; `state/invariants.ts:104`.
- **Observation/alert:** heat/cold alerts in `observe-alerts.ts`.
- **Ledger/NAV:** effect via herd value; no cash post.
- **Exact symbols:** `heatIntakeFactor` `livestock-ration.ts:800`; `advanceHerdForTick` `livestock-tick.ts`; `herdWelfare` `livestock-welfare.ts:88`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Thermal conditions change persisted health (pass). Observation discloses before loss (pass). No dedicated working-dog thermal profile (GD-04). Shelter intervention reaches next tick (pass at source).
