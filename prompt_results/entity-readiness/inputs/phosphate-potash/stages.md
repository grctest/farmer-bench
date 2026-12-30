# Stage roll-up

| Stage | Public entry points | Gate outcome | Key findings | Evidence |
|---|---|---|---|---|
| 1. Identity and catalog | `order_input`, `get_input_market`, `fertilise_field` | Functional | PK-12 (price args silent) | `source-verified` |
| 2. Purchase and inventory | `order_input`, `cancel_input_order`, `get_inventory`, `get_input_market` | Functional | PK-01 (no expiry stamp) | `source-verified` |
| 3. Application mechanics | `fertilise_field` → `applyNutrients` | Functional | `applyNutrients` live for P/K; runoff thresholds live | `source-verified` |
| 4. Best and worst use | `fertilise_field`, `get_field_status`, `get_erosion_status` | Partial | PK-01, PK-05, PK-06, PK-08 | `source-verified` |
| 5. Enterprise interaction | agronomy / harvest / scoring | Functional | harvest removal 0.40/0.30; soil-quality NAV | `source-verified` |
| 6. Observation and alerts | `get_nutrient_status`, `get_field_status`, `get_soil_report`, `get_fertilizer_applications`, `get_observation` | Partial | PK-02, PK-03, PK-04, PK-09, PK-10, PK-11 | `source-verified` |
| 7. Failure and recovery | rejections + retry paths | Partial | PK-02, PK-07, PK-08 | `source-verified` |
| 8. Profit, invariants, repeatability | `runTick`, `assertStateInvariants`, `scoreFarmRun` | Partial / economics not evidenced | PK-14 (open); no fixed-seed probe | `source-verified` |

Overall: **Partially functional**. Technical support is source-verified with listed gaps; economic viability is not evidenced. No runtime probe was executed.

