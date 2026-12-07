# Stage 8 - Harvest timing: right, too early, too late

## Stage question

Is the Jul 5-20 harvest window with `year_offset = 1` enforced and priced: 18-23% typical field moisture, 12-13.5% ideal/safe, 60 lb/bu basis, 16% severe gate; are early (drying bill, shrink, immature dockage, low test weight) and late (shatter, lodging, sprout damage, DON) penalties consumed at settlement and published before booking; and does the Day-365 boundary preserve the mature stand?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_field` (`src/farmbench/tools/registry/field-work.ts:628`), `get_field_status`, `get_field_harvest_outlook` (`src/farmbench/tools/registry/quotes.ts:1085`). |
| Reachable | Pass in a long run | Window absolute days 492-507; requires a 730-day horizon (WW-01). |
| Executed | Partial | Whole-field booking enforces the date window; zoned booking does not. |
| Effective | Partial | Moisture, shatter, delay and sprout are priced on the whole-field settlement; the zone lot carries null moisture and no delay/sprout pricing. |
| Observable & recoverable | Partial | Field status publishes sprout risk and harvest outlook for the field stand; no drydown forecast next to the zoned stand; a refused harvest is non-destructive with `end_day` as the enabling tool. |
| Settled & durable | Pass | The stand survives Day 365 (`src/farmbench/engine/crop-completion.ts:1796-1804`); the lot posts once at completion. |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| Handling profile: 18-23% typical, 12-13.5% ideal/safe, 16% severe, 60 lb/bu | `src/farmbench/catalog/data/grain-handling.json` (`winter_wheat`) | source-verified | Confirmed |
| Harvest window Jul 5-20 + year offset | `winter_wheat.json`; `src/farmbench/catalog/crops.ts:269-281` (`cropCalendarWindow`) | source-verified | Confirmed |
| Whole-field booking enforces the window | `src/farmbench/tools/registry-work-order-harvest.ts:305-370` | source-verified | Confirmed |
| Zoned booking has no window gate | `src/farmbench/tools/registry-work-order-harvest.ts:262-264` dispatches before the gate; `679-830` checks trafficability and zone maturity only | source-verified | **Gap (WW-H05)** |
| `OUTSIDE_HARVEST_WINDOW` carries the 730-day requirement | `registry-work-order-harvest.ts:347-366` | source-verified | Confirmed |
| Field moisture estimate | `src/farmbench/engine/harvest-moisture.ts:30` (`estimateFieldHarvestMoisturePct`), humidity-aware `136` (`estimateFieldHarvestMoistureWithHumidityPct`), used by `src/farmbench/engine/crop-completion-harvest.ts:527` | source-verified | Confirmed |
| Moisture-coupled loss | `src/farmbench/engine/harvest-moisture.ts:373` (`moistureCoupledHarvestLossPct`), consumed at `crop-completion-harvest.ts:579` | source-verified | Whole-field only |
| Drydown and moisture discount | `src/farmbench/engine/harvest.ts:250` (`drydownMoisture`), `300` (`moistureDiscountCents`); elevator shrink/drying at sale `src/farmbench/tools/registry/markets-tool-sell-spot.ts:520-545` | source-verified | Confirmed |
| Shatter loss | `src/farmbench/engine/timing-curves.ts:720-733`, consumed at `crop-completion-harvest.ts:588-605` | source-verified | Whole-field only |
| Lodging loss | Live path `src/farmbench/engine/yield.ts:172` (`lodgingStressFactor`) through agronomy; `timing-curves.ts#lodgingLossFactor` is advisory | source-verified | Confirmed (advisory note) |
| Sprout damage from wet harvest | `src/farmbench/engine/harvest.ts:611-636` (`sproutDamagePctForHarvest`), consumed at `crop-completion-harvest.ts:1220-1235` | source-verified | Whole-field only |
| Sprout damage is published before harvest | `src/farmbench/tools/registry/observability.ts:1057-1070` (`sproutRiskPct`) via `predictedHarvestMoistureFor` (`src/farmbench/tools/registry/w3-read-tools.ts:134`) | source-verified | Field stand only |
| Drydown forecast published | `get_field_harvest_outlook` (`quotes.ts:1085-1130`) reading seven days of field weather | source-verified | Confirmed for a field |
| Day 365 does not reset the stand | Annual stand kept; only perennial expiry removes a stand (`crop-completion.ts:1796-1804`); boundary artifact `docs/reference/consequence-wheat-730d-baseline.json` | source-verified / committed-artifact | Confirmed |
| Zone harvest passes no moisture/delay | `src/farmbench/engine/crop-zone-commit.ts:488-500` (no `moisturePct`, no `daysDelayed`); `harvestZone` defaults moisture null (`crop-zones.ts:1089`) | source-verified | **Gap (WW-C02)** |

## End-to-end trace

1. Public tool: `harvest_field` -> `createHarvestWorkOrder`.
2. Schema/registration/availability: header/combine settings, frost override, traffic override, zone scope (`field-work.ts:628-665`).
3. Handler: whole-field `registry-work-order-harvest.ts:235-668`; zoned `679-900`.
4. Engine mutation: `applyHarvestCompletion` (`crop-completion-harvest.ts:1490-1570`) mints the graded lot; zone commit `harvestZone`.
5. Scheduler/Night: machine binding, combine loss stamp in `src/farmbench/engine/machinery-system.ts:1449-1530`, wet clocks in `src/farmbench/engine/market-system.ts:415`.
6. Observation: field status sprout risk, moisture outlook; lot fields `moisturePct`, `testWeight`, `grade`, `sproutDamagePct`.
7. Ledger/NAV: inventory value and harvest cost; drying and freight debits.
8. Invariants: lot and stand invariants.

## Source-verified specifics

- `estimateFieldHarvestMoisturePct` starts from the maturity moisture band (30-35% for wheat) and dries toward the ideal band at the catalog 1-1.8%/day, with rain pausing drying and rewetting at 0.9%/mm.
- `moistureCoupledHarvestLossPct` charges 0.4 points per point above safe moisture, 0.5 per point below the dry-shatter threshold and 0.3 per delayed day.
- Sprout damage starts at 23% moisture (the catalog typical-harvest maximum): `excess * 2 + wetHours * 0.05`, capped at 100. At 8% the lot is `sprout_damaged`; at 3% it falls to US No. 3 (`harvest.ts:618-636`).
- The 60 lb/bu test weight is the catalog winter-wheat basis and is realized through `grainTestWeightBand` (`crop-quality.ts:2698-2740`).

## Gaps

- The zoned path - the path the shipped field uses - neither enforces the harvest window nor computes moisture, delay, shatter or sprout damage; the 18-23%/16%/60 lb/bu machinery is bypassed (WW-C02, WW-H05).
- On a zone stand, no sprout/drydown observation is available because nothing is persisted on the zone for it.
