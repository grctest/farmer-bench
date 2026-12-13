# Stage 2 - Pond siting and water

## Verdict

**Partially functional.** Water demand (2,000 L/acre/day) is computed from state and weather, and shortfall reaches health and mortality through persisted fields. One Low finding: the published remediation symbols do not match current source (`pondWaterDeliveredL` is absent, `pondDroughtSeverity` is private).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `build_fish_pond` reports siting blocks; `get_fish_pond_status` publishes `waterLPerAcreDay`; `advance_aquaculture_night` is a read-only preview | `crop-animal-expansion.ts` | source-verified |
| Reachable | Water supply is computed at Night from `state.water` (wells or rights) or, with neither, an unmetered catchment bounded by total pond demand | `pondWaterSupplyL` | source-verified |
| Effective - demand | Each stocked pond demands `acres * 2,000 L/day`; farm supply is allocated proportionally across stocked ponds | `advanceAquacultureNight`, `POND_WATER_L_PER_ACRE_DAY` | source-verified |
| Effective - drought | `pondDroughtSeverity(seed, day)` from daily weather (rain > 2 mm = 0; heat x dryness otherwise) curtails supply: no wells/rights -> `demand * (1 - 0.75*drought)`, wells -> capacity * 1440 * condition * (1 - 0.25*drought), rights -> allocation/365 * (1 - curtailment) * (1 - 0.5*drought) | `pondDroughtSeverity`, `pondWaterSupplyL` | source-verified |
| Effective - consequences | Shortage raises `resourceStress`, lowers health (floor 30), raises mortality `0.005 * (1 + stress)`, and is persisted as `waterDeliveredLToday`/`waterShortagePct` | `advanceAquacultureNight`, `FISH_DAILY_MORTALITY_RATE` | source-verified |
| No caller override | No tool accepts a delivered-litre or "water adequate" argument; the delivered figure is engine-derived | `stock_fish_pond`, `manage_fish_pond` entries | source-verified |
| Observable | Water shortage > 5% emits `POND_WATER_SHORTAGE` with delivered vs demand; status publishes the per-acre figure | `advanceAquacultureNight` notices | source-verified |
| Durable | Delivered litres and shortage persist on the pond; oxygen and disease persist too | `FishPondState` | source-verified |
| **Symbol drift** | The task notes name `pondWaterDeliveredL` and exported `pondDroughtSeverity` as the live path; source has only a private `pondDroughtSeverity` and inline `deliveredL` arithmetic | `animal-enterprises.ts` | source-verified (FP-09) |

## Trace

Water is the main environmental constraint on a pond. The delivered volume is never taken from the caller: it is total demand scaled by a farm-wide allocation factor derived from drought and from wells/rights. A shortage becomes both a health debit and a mortality multiplier, so the economic consequence is real. With no water infrastructure the pond still receives `demand * (1 - 0.75*drought)` - the design assumes an unmetered catchment - so a drought can cut supply by up to 75%, not to zero.

## Findings

- **FP-09 (Low)** - published remediation symbols drift from source.
