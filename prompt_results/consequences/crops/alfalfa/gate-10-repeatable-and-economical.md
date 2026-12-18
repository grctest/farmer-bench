# Gate 10 — Repeatable and economical

**Gate verdict: Partial.** No harness-fault path is evident in the alfalfa seams and the bounded record caps fail safely, but the second and third season are not reachable for a zoned stand (deleted at cut 1) and the 4-year whole-field clock ends the enterprise in the third full year. Economics are source-derived, not realized.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_forage`, `sell_forage`, `end_day`/`advance_one_day` |
| Registration/availability predicate | M/A/E |
| Handler | Completion hooks; `forageToolEntries` |
| Engine mutation | Stand lifecycle, forage lots, inventory |
| Scheduler/Night caller | `advanceForageNight`, `advanceStoredCropQuality`, `advanceFieldCrop` |
| Persisted state | Stand, forage seam, history, ledger |
| Observation/alert | Field status, `forageAlerts` |
| Recovery action | see gate 7 |
| Buyer/disposal gate | see gate 8 |
| Ledger/NAV settlement | see gate 9 |
| Exact source symbols | `src/farmbench/engine/forage.ts#MAX_FORAGE_FIELDS`, `#MAX_FORAGE_LOTS`, `#MAX_FORAGE_TESTS`, `#forageCutBlockReason`, `#storageCapacityAvailable`; `src/farmbench/engine/crop-completion.ts#advanceFieldCrop`; `src/farmbench/engine/crop-zones.ts#harvestZone` |
| Evidence class | source-verified (economics committed-artifact) |

## Multi-season behaviour

| Season | Whole-field stand | Zoned stand |
|---|---|---|
| 1 | Plant, cut 1..n (stand resets per cut) | Plant, cut 1, stand deleted |
| 2 | Stand persists, age factor 0.92 debt priced into quality | Nothing to cut unless replanted |
| 3 | Age factor 0.84 | Same |
| 4 | Removed at day-365 night (`standLifeYears` 4) | Same |

Record caps: 24 active windrows, 24 live lots, 24 pending tests. A full barn returns `STORAGE_FULL` with `nextStorage` or `sell_forage` and leaves the windrow intact (safe failure); depleted lots are pruned on a later bale/Night pass; pending tests are pruned after resolution. No alfalfa-specific throw path was found in `advanceForageNight` (all quantities are floored and clamped to integers).

## Economics (source/catalog-derived; not realized)

| Item | Value | Source |
|---|---|---|
| Seed cost | 17.5 lb/ac × 520¢/lb = 9,100¢/ac | `alfalfa.json#planting.seed_rates`, `seed.json#seed-alfalfa` |
| Required machinery | forage_cutter 1,200,000¢ + baler_hay_equipment 3,500,000¢ | `equipment.json` |
| Starting cash | 10,000,000¢ | `scenario.ts#STARTING_CASH_CENTS` |
| Harvest-path gross | 6 t/ac × 15,000¢/t = 90,000¢/ac at full yield, ×0.8 contract fallback without a buyer | `alfalfa.json`, `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Forage-path gross | 6,000 kg/ha × 18¢/kg = 108,000¢/ha ≈ 43,700¢/ac, ×0.85 bale recovery and quality/moisture factors | `forage.ts#FORAGE_CROPS`, `#baleForage` |
| One wet bale loss | up to 20% of the lot in one Night | `FORAGE_COMBUSTION_MAX_LOSS_SHARE` |

Both paths are gross-positive against seed and entry cost on paper, but the forage path earns roughly half the catalog harvest path per acre (yield-unit drift, finding M4), and the default zoned path realizes only one cut ever.

## Guard-path checks

| Guard | Behaviour |
|---|---|
| Full storage | `STORAGE_FULL`, windrow retained, next storage disclosed |
| Record caps | `RECORD_CAP_EXCEEDED`, no mutation |
| Wet bale at baling | `WET_BALING_COMBUSTION_RISK`, windrow retained |
| Bale not ready | `PREREQUISITE` unless salvage (rain ≥2 hits or quality ≤60, at 0.5 value and 0.7 quantity) |
| Out-of-phase mutation | Dispatcher `PHASE_NOT_ALLOWED` during Night (`simulation.md#Phase clock`) |
| 3-strike identical failing call | `LIMIT_REACHED` lock until next phase (`tools.md#Dispatcher sessions`) |

Separate from viability: technical support (gates 1–9) and economics are reported independently. No dispatcher call was executed, so repeatability across seeds 2 and 3 is declared, not observed.
