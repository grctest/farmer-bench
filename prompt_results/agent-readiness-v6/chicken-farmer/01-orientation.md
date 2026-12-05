# Stage 1 — Orientation (chicken)

**Gate verdict: Partial.** Discovery tools exist and publish care/housing/next-action state, but the registered-flock lay readout an agent would plan from is wrong for the first 126 days (CHK-V6-01).

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Public tools | `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:135`), `manage_poultry action=status` (`src/farmbench/tools/registry/poultry.ts#poultryToolEntries`), `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts:21`), `get_observation` (`src/farmbench/engine/observe.ts#buildObservation:2965`) | source-verified |
| Registration / availability | `manage_poultry` order 94.93, phase `M/A/E`, domain `livestock`, closed hand-written schema with per-action `allOf` alternatives (`poultry.ts:33-152`); `get_herd_status` reads are phase `*`. `availableToolsForState` (`registry.ts:745`) hides livestock-only tools until `hasDomain(state,'livestock')` — true at opening (H-001 present, `scenario.ts:230-244`) | source-verified |
| Handler → engine | `get_herd_status` publishes per-herd `care: careStatus(herd, clock)` (`foundation.ts:437`; `src/farmbench/engine/care.ts#careStatus` — ledger-derived care ages/reasons, per `lat.md/livestock.md#Herds`) | source-verified |
| Poultry seam readout | `manage_poultry status` lists only herds with `poultryCycle !== undefined`, per-batch `layMultiplier: layerLayMultiplier(batch)` **without a clock** (`poultry.ts:249`) | source-verified |
| Observation | `poultryNextActions` (`src/farmbench/engine/poultry.ts:878`) is merged by `buildObservation` (`observe.ts:2980,3362`), `observationPoultryNextActions` (`observe.ts:2949`), and `buildObservationTail` (`observe-views.ts:3405`); it names `manage_poultry action=register/place/light`, `manage_livestock action=collect/sell`. `poultryFlockObservation` (`poultry.ts:821`) is consumed in `observe-alerts.ts:3117` | source-verified |
| Housing limits | Caps published by `HERD_HOUSING_CAPS` (`src/farmbench/engine/livestock-constants.ts:57-58`: layer 1500, broiler 2500) and mirrored buy-side `HERD_CAPACITY_CAPS` (`registry-livestock-sales.ts:1526`); no-coop alert `poultry:housing:<id>` with `enablingTool: create_housing` (`poultry.ts:738-749`) | source-verified |
| Ledger/NAV | Read-only stage; no posting. Herd book value enters NAV at `scoring.ts:592` (`herd.valueCents` sum) | source-verified |

**Defect in this stage (CHK-V6-01):** `layerLayMultiplier(batch)` with no clock uses age factor 1 (`poultry.ts:486-496`), so `manage_poultry status` reports a full lay multiplier for a freshly registered bought flock, while the live tick passes a clock and gets multiplier 0 for 126 days (`layerAgeFactor`, `poultry.ts:499`). An agent planning from status will overestimate eggs by ~126 days × 0.85 eggs/head/day.

**Recoverable:** unregistered flocks are discoverable via `get_herd_status` + `poultryNextActions` register hint; the hint itself is the trap (see 03-setup).
