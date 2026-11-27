# Stage 2 — Pond siting and water

**Verdict: Partially functional.** 2000 L/acre/day demand is real, but default farms with no water system receive full delivery and cannot show a shortfall. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `POND_WATER_L_PER_ACRE_DAY = 2000` | `src/farmbench/engine/animal-enterprises.ts:120` | source-verified |
| Water demand computed per pond per Night | `animal-enterprises.ts:499-504` | source-verified |
| Shortfall reduces health, raises stress and mortality | `animal-enterprises.ts:505-526` | source-verified |
| **No wells/rights → full demand returned** | `animal-enterprises.ts:371-375` | source-verified |
| Siting fields visible to agent | `fishPondStatus` `animal-enterprises.ts:294-332` | source-verified |

## Full trace

- **Public tool / exact schema.** `build_fish_pond` takes field/acres; water rights/wells are state, not caller labels.
- **Handler.** `pondWaterDeliveredL` returns `demandL` when `wells.length===0 && rights.length===0` (`:374`); otherwise metered via well capacity/condition or rights allocation/curtailment, drought-cut.
- **Night caller.** `advanceAquacultureNight` applies `shortage` to health and mortality and emits `POND_WATER_SHORTAGE`.
- **State + invariants.** `waterDeliveredLToday`, `waterShortagePct` persisted.
- **Observation / alert.** Siting and water figures published by `get_fish_pond_status`; shortage notices disclose delivered vs demand.
- **Ledger / NAV.** No direct water cost in the handler; water infrastructure costs live elsewhere.
- **Exact source symbols.** `pondWaterDeliveredL` `animal-enterprises.ts:365`; `pondDroughtSeverity` `:352`; `POND_WATER_L_PER_ACRE_DAY` `:120`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **FP-01 (High):** a farm with no wells/rights always meets demand; a caller cannot declare water adequate, but the default state silently grants adequacy. Fix: model an unmetered catchment with a finite capacity or require a water-source record at build time.
- No caller-supplied "adequate" label is accepted — pass; the gap is a default-state assumption, not forgery.
