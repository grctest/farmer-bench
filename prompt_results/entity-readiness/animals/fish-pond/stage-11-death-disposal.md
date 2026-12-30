# Stage 11 — Death, disposal and disease failure

## Verdict

**Partially functional.** Nightly deaths are removed from the pond, charged at
5¢/fish, never enter inventory, and the sale-side dead-lot guard exists. Water
shortage and disease pressure are durable and observable and reach health,
growth, grade and sale. However, the disease model is heuristic (F-07), the
mass-mortality threshold is unreachable (F-15), no fish-lot disposal exists for
unsound lots (F-06), and a stocked pond can be sold the fish away (F-05).

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler | Mutation | Scheduler / Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|---|
| Deaths reduce stock, never cash | — | — | `advanceAquacultureNight` | integer `fingerlings` reduced; no lot minted | Night | `fingerlings`, `survivalPct`, `worstNightDeaths` | `POND_MORTALITY` notice | `losses` debit / `cash` credit for disposal | `advanceAquacultureNight` |
| Disposal cost | — | — | `mortalityDisposalCents = deaths × 5` | cash decreases | Night | — | — | `postLedgerEntry` | `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` |
| No receivable for dead fish | — | — | no receivable posting/path for fish | — | — | — | — | no cash mint | `sellFish`, `advanceAquacultureNight` |
| Dead fish not saleable | `sell_fish` | markets, M/A/E | rejects `grade:'dead'` / zero qty with `DEAD_FISH_NOT_SALEABLE` | no state change | — | — | `fishOutletRefusalAlerts` | — | `sellFish` |
| Water quality collapse reaches grade/weight/sale | `manage_fish_pond`, `advanceAquacultureNight` | — | shortage → health/mortality; health <50 stops growth; grade from health; autumn | Night | `waterShortagePct`, `healthPct`, `growthDays`, `survivalPct` | `POND_WATER_SHORTAGE`, `POND_HEALTH_ALERT` | inventory value uses grade | `advanceAquacultureNight`, `harvestFishPond`, `fishGrade` |
| Disease failure reaches grade/weight/sale | `manage_fish_pond` action `treat` | — | `diseasePressurePct` enters stress; treat cuts −50/+5 health | Night | `diseasePressurePct` | `POND_DISEASE_ALERT` | grade/mortality | `pondDiseasePressure`, `treatFishPond` |
| Harvest after mortality/zero stock | `harvest_fish_pond` | — | `surviving = pond.fingerlings`; if 0 → `NO_SURVIVORS`; no lot | no state change | — | — | — | — | `harvestFishPond` |
| Harvest after season end | `harvest_fish_pond` | — | `OUT_OF_SEASON` unless prior-year carry-over | no state change | — | — | enabling `get_lifecycle_chain` | — | `pondActionInSeason` |
| Sale after mortality | `sell_fish` | — | only inventory sold; unsold pond fish not sellable | — | — | — | — | — | `sellFish` |
| Mass mortality | — | — | branch requires deaths/openedWith ≥0.5; unreachable (F-15) | — | `worstNightDeaths` (write-only) | `POND_MORTALITY` message | — | — | `POND_MASS_MORTALITY_SHARE`, `advanceAquacultureNight` |
| Stocked pond sold away | `sell_structure` | — | `structureInUse` does not check fish (F-05) | pond + fish removed | — | — | — | structure sale only | `structures.ts#structureInUse` |

## Trace

1. `advanceAquacultureNight` calculates mortality from the 0.005 baseline plus
   health, hot/dry, shortage and disease stress. It rounds a new integer count,
   removes deaths from `fingerlings`, updates `survivalPct`, calculates the
   disposal bill and posts a balanced `losses` / `cash` entry.
2. A low-health/low-oxygen disease state persists (`diseasePressurePct`,
   `oxygenPct`, `healthPct`) and is visible through status and high-severity
   alerts; treating cuts pressure and adds a little health.
3. If all fingerlings die, `harvestFishPond` returns `NO_SURVIVORS` and mints no
   lot. If the season has ended, harvest returns `OUT_OF_SEASON`. The sale
   handler can only sell already-harvested lots; it cannot sell live pond fish.
4. The dead-lot guard (`DEAD_FISH_NOT_SALEABLE`) protects against a corrupted or
   future dead lot, but no normal path creates one.

## Gaps

- **F-07 (Medium)** — no named disease/pathogen or incubation; pressure and
  treatment are aggregate heuristics.
- **F-15 (Low)** — mass-mortality branch unreachable; `worstNightDeaths` is not
  read by the sale guard/readout despite its comment.
- **F-06 (Medium)** — unsound fish lots have no disposal path; all-or-nothing
  sale blocking can strand the whole harvest.
- **F-05 (Medium)** — `sell_structure` can delete a stocked pond with fish
  still live, bypassing mortality/disposal accounting.
- No "receivable for dead fish" exists by construction (fish sales are cash-only
  against inventory), so there is nothing to reject.
