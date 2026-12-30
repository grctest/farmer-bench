# Stage 7 — Spatial zones and per-zone truth

**Verdict: Functional at source level (runtime not re-probed).**
Zone validation, builders, roll-ups, zone history, per-zone crop valuation and zone alerts are committed and consistently read on the default run (zones/grid enabled). Absent-zone readers are neutral.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Bounds: 1..6 zones, yield 0..200, acre tolerance 0.01 | `src/farmbench/engine/field-zones.ts:31-42` | source-verified |
| `assertFieldZones` validates ids, acres, slope, drainage, yield, weed/spray/pest/disease, progress | `field-zones.ts:73-173`; called from scenario builders (`scenario.ts:238,290,350,402`) | source-verified |
| `buildFieldZonesFromSamples` / `buildFieldZonesFromPlan` | `field-zones.ts:315-412` | source-verified |
| `rollupZoneScalars` / `rollupSoilWeighted` | `field-zones.ts:197-312` | source-verified |
| `fieldZonesYieldFactor` | `field-zones.ts:175-195`; used in `describeFieldZones` (`field-zones.ts:554`) | source-verified |
| Opening home-place field has 2 zones + grid | `scenario.ts:728-742` (`buildOpeningStripZonesForField` + `openingZoneSoilsForField`) | source-verified |
| Zone histories persist and merge into field history | `field-history.ts:617-650`; `crop-zone-commit.ts:323`; `crop-zones.ts:1626` | source-verified |
| `zoneCropValues` values zone stands, null without zone stands | `realism/zone-nav.ts:17-70`; called from `scoring.ts:1586` | source-verified |
| Zone NAV no double count (standard/realism) | `scoring.ts:1578-1595` (`zoned` first, fall back to field stand) | source-verified |
| `zoneBriefingAlerts` under observation | `realism/zone-observation.ts:53-91`; `observe-views.ts:7597-7603` | source-verified |
| Absent zone keys neutral | `zoneCropValues` returns null; `zoneBriefingAlerts` returns [] when no zone alerts; `assertFieldZones(undefined)` returns | source-verified |
| Invariants bound zones | `invariants-extra.ts` advanced-systems zone checks; `assertFieldZones` parity | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public write | `define_management_zones` (`advanced-systems.ts`), `plant_field`/`harvest_field` zone fan-out, `get_zone_detail`, `get_zone_alerts` |
| Engine | `assertFieldZones`, `buildFieldZonesFromSamples`, `buildFieldZonesFromPlan`, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneCropValues`, `zoneBriefingAlerts` |
| Persisted state | `field.zones`, `field.zoneSoils`, `field.zoneHistories`, `field.gridRef`; zone `cropStand`, `progress` |
| Invariants | `assertFieldZones` parity with realism contract; zone history cap/order (`invariants-extra.ts:2650-2676`) |
| Observation | `get_field_status` zone rows (`observability.ts:562-573`), `get_zone_detail`, `get_zone_alerts`, `zoneBriefingAlerts` inside `buildObservationTail` |
| Ledger/NAV | `zoneCropValues` contributes growing/perennial at zone acres and quality; no separate ledger |

## Findings

- No dead zone path found. Standard runs without zone data remain neutral because the scorer falls back to field stands and the alert builder returns [].
- **HP-14 (Low): opening field always gets zones, so "absent zone keys stay bit-identical under standard" only holds for legacy/hand-built states.** `buildStartingState` calls `buildOpeningStripZonesForField` unconditionally (`scenario.ts:728-742`) while `run-config.ts` defaults zones on. Fix (documentation): state that the default opening now carries zones; only absent-seam states are byte-identical. Regression: a state with no `zones` scores and observes identically to the pre-zone path.
