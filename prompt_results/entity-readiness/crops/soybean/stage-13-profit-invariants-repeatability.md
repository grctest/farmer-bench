# Stage 13 - Profit, invariants and repeatability

**Stage question.** Can a fixed-seed 365-day soybean year be reconciled from 140,000 seeds/ac and minimal N after the 40 lb/ac credit through P/K, lime, crop protection, planting, fuel, drying, shrink, freight, insurance and custom work, to the graded 1,150¢/bu sale, receivables, inventory and NAV? Does a second season prove rotation memory (preceding soybean returns +2% quality and the 40 lb/ac N credit; consecutive soybeans raise `rotationPathogenPressure`)? Do the guard paths fail safely (late planting, untrafficable field, broken combine, wet bin)? And is profitability reported separately from technical support rather than inferred from one seed?

**Recorded run context (not executed).** Seed `farmbench` (the engine's default seed used throughout the deterministic paths), ruleset `standard` (`buildStartingState` sets `configId: 'standard'`, `src/farmbench/engine/scenario.ts:764`), opening scenario `buildStartingState(catalog)` with one 40-acre `F-001` field (`scenario.ts:702-706`) and $100,000 cash (`:83`), horizon 365 days, four phases per day. No runtime probe was authorized; every claim below is source-derived or committed-artifact.

**Verdict: Partially functional.** The technical loop is wired end to end on the whole-field path; the economic result is **not established** and, on the purchased-seed path, is source-derived negative. A second season is not safely repeatable on the zoned path because of a lot-id collision.

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Every tool in the loop is registered once. |
| Reachable | Pass | source-verified | Opening fleet has a planter and a soybean-capable grain header. |
| Executed | Partial | source-verified | Whole-field path settles fully; zoned default path is reduced. |
| Effective | Partial | source-verified | Several advertised mechanics do not reach the default path; ceiling unbounded. |
| Observable & recoverable | Pass | source-verified | Guard paths return specific codes and enabling tools. |
| Settled & durable | Partial | source-verified | Ledger/NAV post once, but a retained prior-season lot makes the next season's zone harvest collide on lot id and fail the uniqueness invariant. |
| Repeatable & economical | Fail (economic) / Partial (technical) | source-verified + arithmetic | Purchased seed costs more than the maximum gross revenue; rotation memory itself persists correctly. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Opening cash and operating line | `src/farmbench/engine/scenario.ts:83-84` (`STARTING_CASH_CENTS = 10_000_000`, `OPERATING_LINE_CENTS = 5_000_000`) | source-verified | Confirmed |
| Opening field 40 acres | `scenario.ts:702-706` | source-verified | Confirmed |
| Opening fleet has a planter and a soybean header | `src/farmbench/catalog/data/equipment.json` `starting_fleet` (`planter_8row`, `combine_class7`, `grain_header_20ft`); `grain_header_20ft.crop_scope` includes `soybean` | source-verified | Confirmed |
| Spot price enters the run from the catalog | `scenario.ts:638-646`, `:776` | source-verified | Confirmed |
| Seasonal factor discounts the harvest-time quote | `src/farmbench/engine/markets.ts:409-410` (`PRE_HARVEST_PREMIUM` 0.04, `HARVEST_DISCOUNT` 0.1), `:470-495` | source-verified | Confirmed |
| Seed SKU price is 1¢/seed | `src/farmbench/catalog/data/products/seed.json:38-...` (`seed-soybean`, `base_price: {amount_cents: 1, unit: 'seeds'}`) | source-verified | Confirmed |
| Seed purchase charges base price x quantity | `src/farmbench/engine/input-market.ts:661-668`, `:751-757` | source-verified | Confirmed |
| Max bulk discount is 10% | `src/farmbench/catalog/data/products/manifest.json` `coop_standard.bulk_discounts` (1,000 bps at 50+ units) | source-verified | Confirmed |
| Planting real seed is charged at the lot's value | `src/farmbench/tools/registry-work-order-planting.ts:437-461`, `:504-553`, `:1029-1048` | source-verified | Confirmed |
| The no-seed fallback is 10% of gross | `src/farmbench/engine/crop-valuation.ts:26-43` (`provisionalCropSeedCostCents`), `PROVISIONAL_SEED_COST_SHARE` | source-verified | Confirmed |
| The catalog lint already works around the floor price | `src/farmbench/catalog/economics.ts:89-120` (`seedCostCentsPerAcre`, floor-price branch at `:97-107`) | source-verified | Confirmed |
| N reference cost (catalog indicator) | `catalog/economics.ts:123-137`; price `src/farmbench/catalog/data/products/fertilizer.json` (`fertilizer-n` 55¢/lb) | source-verified | 30 lb x 55¢ = $16.50/ac, $660 on 40 ac - not reduced by the 40 lb legume credit in the indicator |
| RMA soybean profile (APH 62, 1,109/1,263¢) | `src/farmbench/engine/calibrated-finance.ts:161-173` | source-verified | Confirmed |
| Rotation memory is bounded to 4 seasons and persists | `src/farmbench/engine/field-history.ts:18-35` (`withFieldHistory` slices to -4) | source-verified | Confirmed
| Preceding soybean gives +2% to the next crop | `src/farmbench/engine/crop-quality.ts:640-675`, consumed at `agronomy.ts:2031-2034` | source-verified | Confirmed
| Preceding soybean gives the 40 lb/ac N credit | `crop-completion-harvest.ts:621-641` | source-verified | Confirmed on whole-field path
| Consecutive soybean raises pathogen pressure | `crop-quality.ts:1685-1712` (`rotationPathogenPressure`) | source-verified | Confirmed
| Late planting guard | `timing-curves.ts:433-450`, `:1019-1032`; `crop-completion.ts:837-844` | source-verified | Priced and coverage-void, not a hard refusal
| Untrafficable guard | `registry-work-order-planting.ts:797-807`, `:1744-1754` | source-verified | Refused unless override
| Broken combine guard | `src/farmbench/engine/harvest.ts:517-...` (`rockIngestionOutcome` sets downtime/out-of-service), `src/farmbench/engine/machinery-system.ts` (out-of-service machines not bound) | source-verified | Confirmed
| Wet-bin guard | `drying.ts:1301`, `market-system.ts:413-434`, `:550-589` | source-verified | Clock + heating + shrink, not a hard refusal
| Zone harvest lot id has no year component | `src/farmbench/engine/crop-zones.ts:1131` (`L-${fieldId}-${zoneId}-${cropId}...`) | source-verified | **Second-season collision**
| Inventory lot ids must be unique | `src/farmbench/engine/state/invariants.ts:1270-1273` (`assertUnique(state.inventory.map(lot => lot.id))`) | source-verified | A retained prior-season lot makes the next zone harvest throw at the end of the tick
| Scoring uses terminal NAV components | `src/farmbench/engine/scoring.ts:1028-1104`, zone NAV at `:1197` | source-verified | Confirmed
| Invariants run every tick | `src/farmbench/engine/tick.ts:116-118` | source-verified | Confirmed

## Arithmetic (source-derived, 40-acre opening field)

- Ceiling revenue: 40 x 70 bu/ac x 1,150¢ = 3,220,000¢ = **$32,200**.
- Purchased seed at the full catalog rate: 40 x 140,000 = 5,600,000 seeds; at 1¢ less the 10% bulk tier = 5,040,000¢ = **$50,400** (without the tier, $56,000).
- The seed bill alone is **1.56x** the maximum possible gross revenue and **2.4x** a 45 bu/ac realized crop ($20,700).
- Fallback seed charge (no seed bought): 10% x $32,200 = **$3,220**.

This is arithmetic on published prices, not a simulated run; it shows an impossibility on the purchased-seed path rather than a measured loss.

## End-to-end trace

- **Public tools:** the whole crop loop: `order_input`, `plant_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `harvest_field`, `store_grain`, `manage_storage`, `haul_load`, `sell_spot`/`sell_direct`/`deliver_to_coop`/`settle_specialty_contract`.
- **Schema / registration / availability:** one registry, unique names (`registry.ts:643-651`), phase gating (`:675-691`), state gating (`:747-771`).
- **Handler:** work-order handlers create orders; the scheduler binds resources and completes them; completion handlers mutate crop/soil/inventory.
- **Engine mutation:** plant -> stand; agronomy -> GDD/quality/soil; harvest -> lot/history/credit; storage Night -> shrink/grade; sale -> cash/contract.
- **Scheduler / Night:** `createSchedulerSystem`, `createAgronomySystem`, `createMarketSystem` in the canonical order.
- **Observation:** `buildObservation` (`observe.ts:2931`), `get_field_status`, `get_storage_status`, `get_market_standing`.
- **Ledger / NAV:** `postLedgerEntry` (`ledger.ts:147`), `scoreFarmRun` (`scoring.ts:1028`).
- **Invariants:** `assertStateInvariants` at the end of every tick.

## Source-verified specifics

- Rotation memory is durable across the year boundary: the field history keeps the last four seasons, the +2% branch checks the last entry, and the N credit is a soil write, so a following corn reads both. A consecutive soybean both raises pathogen pressure and is denied the second N credit by the guard.
- The guard paths are priced rather than silently ignored: late planting voids coverage at 0.7, an untrafficable field is refused, a rock-struck combine goes out of service, and a wet bin accumulates a clock, heating risk and shrink.
- Technical support and economics are different answers: the loop is wired, but the economic snapshot is negative on the seed-purchase path.

## Gaps

- **Critical (SBA-02):** the zone lot id is not year-unique; a retained prior-season lot crashes the tick on the uniqueness invariant in season two.
- **High (SBA-03):** the seed SKU price makes the purchased-seed path lose money at any attainable yield.
- **Medium (SBA-05):** the 70 bu/ac ceiling is not a bound, so the economic ceiling is not even well defined.
- **Not verifiable:** fixed-seed profitability. No runtime probe was performed; a source-only audit cannot claim a run reaches a terminal state.
