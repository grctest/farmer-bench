# Stage 5 - Health, mortality and biosecurity

## Verdict

**Partially functional.** Mortality is a real compounded 0.5%/day floor applied to an integer stock, with health, survival, oxygen and disease persisted and observable. Treatment and aeration exist and are once-per-pond-day. There is no named disease, withdrawal or condemned-lot model (FP-04).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_fish_pond` (`aerate`, `treat`, `repair`, `care`), `get_fish_pond_status` | `crop-animal-expansion.ts` | source-verified |
| Reachable | Treat/aerate need a stocked pond, cash and an available worker; once per pond-day (`ALREADY_TREATED`/`ALREADY_AERATED`) | `treatFishPond`, `aerateFishPond` | source-verified |
| Executed - mortality | `mortality = 0.005 * (1 + stress)` with stress from health, heat, water shortage and disease; `survivalPct = max(40, prior*(1-mortality))`; integer survivors are `min(fingerlings, round(fingerlings * survival/prior))`, deaths charged 5c disposal cash | `advanceAquacultureNight`, `FISH_DAILY_MORTALITY_RATE`, `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` | source-verified |
| Non-negative | Survivors are clamped to `[0, fingerlings]`; the pond stock is an integer count | `advanceAquacultureNight` | source-verified |
| Executed - health | Night health moves `+3` if cared within 3 days else `-2`, `-3` if overfed, `-5*resourceStress`, `-diseaseStress`, clamped 30-100 | `advanceAquacultureNight` | source-verified |
| Executed - actions | Care: +10 health, 500c. Treat: disease -50, health +5, 1,200c. Aerate: oxygen +30, 800c. Repair: structure condition per point at 400c | `careForFishPond`, `treatFishPond`, `aerateFishPond`, `repairFishPond` | source-verified |
| No caller reset | No tool accepts health, survival, oxygen or disease values; they are engine-derived | tool entries | source-verified |
| Observable | Alerts for water shortage, oxygen, disease, mortality, mass mortality, health and care due; status publishes health/survival/oxygen/disease/condition | `advanceAquacultureNight`, `fishPondStatus` | source-verified |
| Durable | Health, survival, oxygen, disease, condition, worst-night deaths persist on the pond | `FishPondState` | source-verified |
| **Disease model gap** | Disease is a single 0..100 pressure with a generic 1,200c treatment; no pathogen identity, no withdrawal, no lot condemnation, no named disease state | `pondDiseasePressure`, `treatFishPond` | source-verified (FP-04) |

## Trace

Mortality compounds a stress multiplier on top of the 0.5%/day floor rather than replacing it, and a survival floor of 40% bounds total loss. Deaths are integer-removed from the pond and charged a cash disposal cost, so death is never cash. Health is the bridge to harvest grade (>= 85 A, >= 70 B, else C). Treatment and aeration are real paid state changes, but they are generic: the pond never carries a named disease that could spread, require withdrawal or condemn a lot.

## Findings

- **FP-04 (Low)** - no named pond disease/treatment model; pressure and a generic treat action only.
