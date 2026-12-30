# Stage 6 — Observation and alerts

## Scope

Verify status/scouting tools and `buildObservation` disclose inventory, rate, window and the next enabling tool; a hidden expiry or empty inventory is agent friction.

## Evidence matrix

| Observation | Surface / symbol | Discloses | Gap | Evidence |
|---|---|---|---|---|
| P/K soil pools and sufficiency | `get_nutrient_status` (`observe`, phase `*`, read-only) | Soil N/P/K kg/ha, pH, lime status, sufficiency bands, `nutrientUptakeProfile` rows (potential/actual/beta peak), `enablingTool: fertilise_field` | Does not inspect inventory; always says `fertilise_field` even when stock is zero (PK-02). No lb/ac rate or P₂O₅/K₂O conversion (PK-04). Schema rejects advertised `cropId` (PK-11). | `source-verified` |
| Field status | `get_field_status` (`observe`, phase `*`) | `soil.phosphorusKgHa`, `soil.potassiumKgHa`, pH, organic matter, texture, runoff fields | Runoff uses full daily precip and no managed-field gate vs engine (PK-03) | `source-verified` |
| Soil tests | `get_soil_report` | Soil-test history, status, Mehlich-3 P/K ppm, texture prior, limitations | None material for P/K | `source-verified` |
| Inventory | `get_inventory` (`observe`, phase `*`, paged) | Every lot including fertilizer product, quantity, unit, valueCents | No planned/reserved quantity per open work order in the lot read (reservation is in work-order data) | `source-verified` |
| Input quote / ETA | `get_input_market` (`markets`, phase `*`) | Base price, provenance, unit price, unit, supplier, bulk tiers, onHand, inTransit, ETA, shocks | — | `source-verified` |
| Completed applications | `get_fertilizer_applications` (`observe`, phase `*`) | Year/day/phase, field, product, rate, acres, quantity lb, filtered by year | Only complete orders, not planned/reserved orders | `source-verified` |
| P/K loss read | `get_erosion_status` (`observe`, phase `*`) | `runoffPKgHa`, `runoffKKgHa` from `runoffForField` | This path is consistent with engine; the field-status path is not (PK-03) | `source-verified` |
| Overall observation | `get_observation` → `buildObservation` | `pendingInputs` array (correct `input_delivery` filter), `finance`, `fields`, notices, alerts | No fertilizer inventory/P/K block or max-rate in observation; `logistics.pendingInputs` filters wrong kind (PK-09); alert fires on baseline soil (PK-10) | `source-verified` |
| Alerts | `observe-alerts.ts` nutrient block | Low-severity alert with `enablingTool: get_nutrient_status` when erosion > 0 or soil P > 12 / K > 90 | Fires from day 1 on loam/clay before any fertilizer or rain; message conflates runoff and sufficiency (PK-10) | `source-verified` |
| Expiry | `fertilizerLotExpiryDay` / `isFertilizerProductExpired` | Reads a lot expiry if present | No production writer stamps `productExpiryDay`, so there is nothing to disclose (PK-01) | `source-verified` |

## Window and rate disclosure

- The only published P/K "window" is the shared trafficability/weather work window (shown via `get_field_status` trafficability and `get_field_status`/notices). There is no P/K crop-stage window or rate ceiling in the reads.
- The maximum 300 lb/ac is not in `get_nutrient_status`, `get_input_market`, or the `fertilise_field` description (PK-06).
- `get_nutrient_status` reports the *enabling tool* but not the *enabling prerequisite* (stock and cash). The rejection for `INSUFFICIENT_INVENTORY` also lacks an enabling tool (PK-02).

## Stage verdict

- Evidence class: `source-verified`; no runtime probe.
- Outcome: **Partial** — the necessary reads exist and disclose persisted soil/application truth, but next-enabling-tool guidance is not stock-aware, the field-status runoff read diverges from the engine, the rate ceiling is hidden, and one alert is noisy.

