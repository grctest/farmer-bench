# Stage 6 — Observation and alerts (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: partially functional.** Price, inventory, soil P/K, sufficiency,
rate/window rejections and next-enabling-tool hints are disclosed from persisted
state, but zoned P/K is invisible to field reads (PK-12), the runoff readout
disagrees with settlement (PK-1), the 300 lb/ac cap is not published (PK-8), and
the provider schema over-advertises (PK-9). All claims are **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | `tools/registry/observe.ts#observeToolEntries`: `get_observation` (order 0), `get_inventory` (order 2), `get_soil_report` (20). `tools/registry/markets.ts#get_input_market` (74). `tools/registry/observability.ts#get_field_status` (1.5), `#get_nutrient_status` (1.93), `get_crop_guide` (7.5). All phase `'*'`. | source-verified |
| Reachable (R) | pass | Read tools have no domain prerequisites; `get_nutrient_status` accepts `fieldId`/`field_id` and optional crop/stage; `get_input_market` is callable with no args. | source-verified |
| Executed (X) | pass | `get_input_market` maps all catalog products through `inputMarketQuote` (`markets.ts:2048-2057`); `get_nutrient_status` resolves field then stand uptake (`observability.ts:2577-2617`); `buildObservation` projects persisted lots and in-transit orders (`observe.ts:279, 317, 2799`). | source-verified |
| Effective (F) | partial | Discloses price, stock, ETA, standing, soil pools, sufficiency, lime status, `enablingTool: 'fertilise_field'` (`observability.ts:2618-2648`). Runoff numbers come from `observe-views.ts:3594-3604` without the settlement managed gate (PK-1); zoned pools absent (PK-12); max rate absent (PK-8). | source-verified |
| Observable (O) | partial | Rejections are specific (`INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`, `RATE_ABOVE_MAX`, `EXPIRED_PRODUCT`, `TOP_DRESS_CUTOFF`); `activate_work_order` is advertised on proposals (`tool-domains.md#Work-order tools`). Silent tolerance of irrelevant schema keys is PK-9. | source-verified |
| Settled/durable (S) | pass | All listed reads are pure; they project persisted state and post no settlement. | source-verified |
| Repeatable (P) | pass | Reads are deterministic over persisted state; no hidden expiry or caller-supplied quantity enters them. | source-verified |

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | `get_input_market` (36 declared keys), `get_inventory` (29), `get_observation` (29), `get_field_status` (34), `get_nutrient_status` (32), `get_soil_report` and `get_crop_guide` per `tools/input-schema-fallbacks.json`. `variable_rate_apply` (179) writes prescriptions/log lines with visible deterministic ids. |
| Registration / availability predicate | `observeToolEntries`/`observabilityToolEntries`/`marketsToolEntries` spread once into `TOOL_REGISTRY` (`registry.ts:136, 169` etc.); all reads phase `'*'`, no dry-run wrapping for `observe`. |
| Handler | `get_input_market` handler `markets.ts:2029-2080` (ignored read filters echoed at 2033, 2076); `get_nutrient_status` handler `observability.ts:2575-2649`. |
| Engine mutation | None. |
| Scheduler/Night caller | `observation` slot in `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (42) runs after `scoring`; `buildObservation` and `fieldDecisionProjection` publish state after settlement. |
| Persisted state and invariants | Reads use `state.inventory`, `state.fields[].soil`, `stand.soilNutrientUptakeKgHa`, `state.scheduled`, `state.notices`; notice ids deduplicated by `assertNoticeStableIdReemission` (`tick.ts:111-114` under env flag). |
| Observation / alert | `runoffPKgHa`/`runoffKKgHa` advisory (`observe-views.ts:3585-3605`), sufficiency bands, `worn_spreader` warning, `INPUT_ETA_REVISED`, `INPUT_DELIVERY_LATE`, `RATE_ABOVE_MAX` data with `maximumRateLbPerAcre`. |
| Ledger/NAV settlement | None (read-only tools). NAV buckets are published through `get_nav_breakdown`, which includes inventory soil-N/P/K signed components as documented in `lat.md/scoring.md`. |
| Exact source symbols | `tools/registry/observability.ts#get_nutrient_status`, `#get_field_status`; `tools/registry/markets.ts#get_input_market`; `engine/observe-views.ts` runoff block; `engine/observe.ts#buildObservation`; `tools/registry/observability-variable-rate.ts#variableRateApply`. |
| Evidence class | source-verified |

## What an agent can actually learn (source-verified)

- **Price / availability:** `get_input_market` returns per-product `unitPriceCents`,
  `available`, `etaTick`, bulk tiers, supplier standing, active shocks and
  macro-index terms — derived from catalog + state, not the caller
  (`markets.ts:2048-2077`; committed readout shape in
  `docs/reference/tools/observe.json` is a historical **committed-artifact**).
- **Inventory:** `get_inventory` lists lots with `productId`, `quantity`, `unit`,
  `valueCents`; `buildObservation` carries in-transit prepaid input orders
  (`observe.ts:2799`).
- **Rate / window / next tool:** `get_nutrient_status` publishes P/K pools, pH,
  lime status, sufficiency rows, `limitingNutrient`, and
  `enablingTool: 'fertilise_field'` (`observability.ts:2618-2648`); an
  unactivated proposal carries `enablingTool: 'activate_work_order'`
  (`tool-domains.md#Work-order tools`, `maybeActivateCropWorkOrder`).
- **Hidden-expiry check:** expiry is read from the persisted lot's
  `productExpiryDay` (`nutrient-timing.ts#fertilizerLotExpiryDay` 423-439) and
  surfaced by `EXPIRED_PRODUCT` with a reason; it is not hidden from an agent
  that inspects the lot.

## Findings

- **PK-12 (Medium)**, **PK-1 (Medium)**, **PK-8 (Low)**, **PK-9 (Low)** — see
  [findings-and-fixes.md](findings-and-fixes.md).
- No hidden P/K inventory or caller-supplied P/K quantity was found in the read
  path.
