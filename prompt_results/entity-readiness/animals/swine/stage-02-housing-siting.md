# Stage 2 — Housing and siting (best/worst)

**Verdict: Mostly functional.** Density/welfare/water/ventilation are live; facility assignment rejects missing/full facilities. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `HERD_HOUSING_CAPS.swine = 100` | `src/farmbench/engine/livestock-constants.ts:50-59` | source-verified |
| Buy cap 100 authoritative + structure headroom | `registry-livestock-sales.ts:1472-1504` | source-verified |
| Welfare from persisted housing, density, bunk/trough/creep, care | `src/farmbench/engine/livestock-welfare.ts:88-219` | source-verified |
| Ventilation / water levers modify heat intake | `src/farmbench/engine/livestock-ration.ts:795-845` | source-verified |
| Facility capacity check rejects over-full | `registry-livestock-sales.ts:1486-1504` | source-verified |

## Full trace

- **Public tool / exact schema.** `housing`/`housingId` on `buy_livestock`; facility rows in catalog; water quality/ventilation seams in livestock tools.
- **Registration / availability.** Provider-visible buy and water/ventilation tools.
- **Handler / engine mutation.** Species cap first, then structure headroom; welfare scores persisted housing kind, head/cap, trough spaces and creep warmth.
- **Scheduler/Night caller.** `advanceHerdForTick` consumes density/heat; `herdWelfare` recomputed from state.
- **Persisted state + invariants.** `herd.housingId`, `state.housings`, `herd.waterQuality`, `herd.creepZoneWarmed`; invariants bound head/reserves.
- **Observation / alert.** `buildObservation` and `observe-alerts.ts` publish pen/housing issues with enabling tools.
- **Ledger / NAV.** Housing capital in `state.structures`, counted once in NAV.
- **Exact source symbols.** `HERD_HOUSING_CAPS` `livestock-constants.ts:50`; `herdWelfare` `livestock-welfare.ts:88`; `heatIntakeFactor` `livestock-ration.ts:800`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- "8 L/head/day water" is catalog (`animals.json:104`) and `sizeWater` (`livestock-ration.ts:410`) uses it; ventilation/density/water levers change intake in the same tick (`:833-843`).
- "Sited beside a well/downwind neighbour/sensitive crop" is covered by environmental setback tools, not by a swine-specific acquisition rejection — SW-04 (Medium).
