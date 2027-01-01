# 03 · Farming leased acres

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 (year 0, day 1–365).

## Goal

Produce on leased ground: `order_input`, `plant_field`, `irrigate_field`,
`harvest_field`, `activate_work_order`; verify leased fields enter the normal
agronomy/scheduler paths, water rights are obtainable, and no owned-land
assumption blocks production.

## Findings summary

- Nothing in the agronomy/scheduler path gates on `tenure === 'owned'`. The
  owned-only checks found are scoped to land enterprises, fish ponds, property
  tax, lender collateral and NAV land value — not crop production.
- Leased parcels without `home_yard` or `irrigation_pivot` features have no
  default water right (`parcelSupportsIrrigation` returns false) and
  `irrigate_field` refuses with `NO_WATER_RIGHT`. The tenant can obtain one via
  `buy_water_right` (no tenure gate; posts cost to `land`/`cash`).
- Fields materialized by `create_lease` do **not** copy the catalog parcel
  `features` (unlike the opening field, `scenario.ts:708`). The irrigation order
  gate re-reads catalog features (`field-work-irrigation-gates.ts:60`), so
  watering can succeed, but `observe-alerts.ts` and `servicePivot`
  (`water-operations.ts:701`) read `field.parcelFeatures` and report no system
  (PTF-08).
- Leased fields are normal `FieldState` entries: agronomy ticks over
  `state.fields` (`agronomy.ts:1360`), the scheduler resolves orders against
  `state.fields`/`state.workOrders`, and no ownership check exists.

## Evidence matrix

| Stage action | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Buy inputs | `order_input` (`inputs`, M/A/E) | registry inputs entries; no gate | `registry/inputs.ts` | inventory lot / cost post | inventory consumed by planting/spray | inventory lots + ledger; `assertLedger` | `get_inventory` / observation | input cost to cash/inventory | `order_input` | source-verified |
| Plant leased field | `plant_field` (`field_work`, `*`; zones optional) | `field-work.ts:255`; no lease/tenure gate | `field-work.ts:270` | creates planting work order (queued/active) | `scheduler` TickSystem progresses work orders; `createAgronomySystem` grows stand | field `cropStand`; work-order invariant `assertWorkOrders` | `get_work_orders`, observation fields | input cost, machinery fuel/wear | `plant_field`, `createAgronomySystem` | source-verified |
| Irrigate leased field | `irrigate_field` (`field_work`, M/A/E) | `field-work.ts` + gates in `field-work-irrigation-gates.ts:64` | shared order gate | `checkIrrigationFeasibility` → `ensureFieldWater` uses catalog parcel features; consumes allocation | Night/agronomy soil water settlement | `state.water.rights`/`wells`, soil `waterMm`; `assertWater` | water service observation; `checkIrrigationFeasibility` probes same gate | electricity/energy expense on pumping | `checkIrrigationFeasibility` (`water-rights.ts:718`), `ensureFieldWater` (`water-rights.ts:257`), `parcelSupportsIrrigation` (`water-rights.ts:185`) | source-verified |
| Buy water right (leased field) | `buy_water_right` (`water`, M/A/E) | `registry/water.ts:325`; no tenure gate | `registry/water.ts:329` | `acquireWaterRight` adds right + well for field | Night resets annual use | `state.water`; well capacity > 0 invariant | water status readout | cost debit to `land`, credit `cash` | `acquireWaterRight` (`water-rights.ts:302`) | source-verified |
| Harvest leased field | `harvest_field` (`field_work`, `*`) | registry; no gate | `field-work.ts` | harvest work order / crop completion | `crop-completion-harvest` and Night settlement | harvest summary + inventory lot; `assertHarvestSummaryState` | harvest summary/observation | crop inventory value; sale via market | `harvest_field`, `crop-completion-harvest.ts` | source-verified |
| Activate work order | `activate_work_order` (`scheduler`, M/A/E) | registry scheduler entries | scheduler handler | binds machine + operator or keeps queued | scheduler TickSystem | work-order bindings; `assertWorkOrders` | `get_work_orders`, capacity board | fuel/wear on completion | `activate_work_order`, `scheduler/index.ts` | source-verified |
| Field setback fields | n/a (engine helper) | `water-rights.ts:1503,1518` | n/a | computes setback distances from features | n/a | `field.distanceToWaterM/...` on opening field only | alert readouts | n/a | `fieldSetbackDistancesFromFeatures`, `withFieldSetbacks` | source-verified |

## Gates

- **Exposed:** pass — production tools are registered, phase-correct, schemas
  admit field ids/zones.
- **Reachable:** pass — leased fields are ordinary `state.fields`; water is
  reachable via `buy_water_right` or pivot/home_yard features.
- **Executed:** pass — work orders bind/queue with activation path; scheduler
  and agronomy ticks iterate fields.
- **Effective:** pass — agronomy changes soil/stand, harvest produces inventory;
  `checkIrrigationFeasibility` reads state water and field soil.
- **Observable/recoverable:** ⚠️ — irrigation order gate reads catalog parcel
  features while the observation reads `field.parcelFeatures`, which
  `create_lease` never sets (PTF-08). Rejection codes are specific.
- **Settled/durable:** pass — inventory, crop stand, work orders persist;
  Night settles water/energy and harvest.
- **Repeatable:** pass — second season reuses the same fields.

## Status

- Evidence class: `source-verified`.
- Outcome: production loop works on leased ground from source; water-feature
  observability gap (PTF-08); runtime not re-probed.

**Post-remediation (2026-12-31):** `create_lease` and `lease_pasture` copy the parcel features and setbacks onto the field (PTF-08), so the irrigation observation and the order gate agree. See [findings-and-fixes.md#Implementation status](findings-and-fixes.md).
