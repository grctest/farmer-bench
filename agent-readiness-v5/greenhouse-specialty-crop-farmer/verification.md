# Verification — source-only audit

## Constraints observed

- Work stayed inside `/workspace/farmer-bench`.
- Read all 61 non-test Markdown files directly under `lat.md/`, excluding `lat.md/tests/**`, `lat.md/.cache/**`, plus root `README.md`.
- Did not read `plans/` or `deferred/`.
- Did not run tests, Bun, CLI commands, scripts, runtime probes, shell commands or live providers.
- Did not modify `src/`, `tests/`, catalogs, config or `lat.md/`.
- Did not run `lat check`; the operator constrained this task to file reading/searching and report writing.
- Current-source findings were formed before reading v4; v3 was consulted afterward for historical status/probe context.

## Evidence classification

| Label | Meaning | Examples in this audit |
|---|---|---|
| Source-verified | Traced in current source, not executed | Registry entries, handler branches, invariant predicates, settlement formulas, absence of pumpkin scope. |
| Source-derived arithmetic | Manual math from current constants | Structure energy totals, transplant population factors, crop gross ceilings, postharvest unit-corrected contributions. |
| Committed-artifact | Read from an existing artifact, not recomputed | `docs/reference/scripted-year-baseline.json` seed results and hashes. |
| Historical runtime | Probe output recorded in older audit prose | v3 injected-lot processing/direct-sale probes; v4 source-only conclusions. Not current post-v4 runtime proof. |

## Stage coverage matrix

| Stage | Public schemas/registration/availability | Dispatcher route | Prerequisites/capacity | State mutation | Night settlement | Observations | Invariants | Economics | 365-day feasibility |
|---|---|---|---|---|---|---|---|---|---|
| 1 Orientation | `get_protected_structure_status`, `get_postharvest_status`, `manage_greenhouse`, `get_field_status`, `get_observation`, `get_climate` | Registry → `findTool` → phase/read-only checks | Read-only; reflection/Night differences traced | None | None | Compact protected/postharvest/transplant views and alerts traced | `assertGreenhouseState` traced | Missing data prevents budget planning | No protected history/capacity detail |
| 2 Capital/setup | `build_protected_structure`, `manage_greenhouse enable/climate` | Dispatcher → handlers | Field/structure/funds/setpoint traced | Balanced capital, field/structure/climate writes | Scheduler base energy + labor mode energy traced | Status/opportunities traced | Expansion/greenhouse bounds traced | Costs, NAV, double energy, free energy | Annual energy arithmetic; no observed ledger |
| 3 Transplants | `raise_transplants`, `plant_transplants` | Expansion handler → planting builder → scheduler | Nursery/greenhouse, cells, dates, full-field seed target, queue traced | Batch/ledger/bonus/order writes | None direct | Transplant alerts/count view traced | Batch count/basic fields only | Double seed charge; scale/payback impact | 3/4 crops underpopulated on 40 ac |
| 4 Planting/tending | `plant_field`, `spray_field`, `scout_field`, `manage_greenhouse scout/beneficials` | Field/greenhouse handlers → work orders | Machine/operator, label/REI, trafficability, scouting gate traced | Orders, scouting, releases, crop quality | Humidity/disease effect applies through labor Night pass | Alerts and field stress traced | Greenhouse/REI/label state traced | Input/labour/energy implications | IPM decision seam incomplete |
| 5 Harvest/postharvest | `harvest_field`, line build/process/status | Field/expansion handlers → scheduler/completion | Maturity, implement scope, capacity, funds traced | Harvest lot, line capital, graded lot, ledger | Invariant checked next Night | Status/observation traced | Unique IDs, 3-day cap, greenhouse bounds | Unit error, negative unit-corrected margins | Pumpkin blocked; four-day crash |
| 6 Sale/profit | `sell_direct`, specialty tools, `sell_spot` | Market handlers → engine sale/settlement | Channel/crop/cert/capacity/identity traced | Inventory/cash/ledger/standing | Receivable/contract settlement not central to direct path | Market standing/status traced | Inventory/identity constraints traced | Direct cash works; specialty identity and payback open | No protected-pure fixed-seed result |

## Key source traces

### Registration and schemas

- Canonical registry assembly: `src/farmbench/tools/registry.ts:111-190`, uniqueness at `:428-438`.
- Protected groups: `registry/greenhouse.ts:28-155`, `registry/crop-animal-expansion.ts:57-689`.
- Generated fallback schemas: `registry.ts:239-253`, `:374-425`; `input-schema-fallbacks.ts:519-532`, `:700-818`.
- Required-argument table excludes protected tools: `registry.ts:255-310`.
- Dispatcher phase/read-only/bankruptcy/availability/schema/handler route: `runner/dispatcher.ts:881-1179`, `:1384-1527`.

### State, Night and invariants

- Canonical system order: `src/farmbench/engine/tick.ts:26-43`.
- Scheduler Night automation: `src/farmbench/engine/scheduler/index.ts:1271-1279`; `src/farmbench/engine/automation.ts:358-368`.
- Owner-only Night domains: `src/farmbench/engine/labor-system.ts:541-564`, `:593-610`.
- Invariant hub: `src/farmbench/engine/state/invariants.ts:88-149`.
- Unique inventory IDs: `invariants.ts:788-809`.
- Postharvest/transplant/structure bounds: `src/farmbench/engine/state/invariants-extra.ts:110-163`.
- Greenhouse bounds: `invariants-extra.ts:848-874`.
- Night validation: `src/farmbench/engine/facade.ts:287-303`.

### Economics and sales

- Structure profiles/cost/NAV writes: `src/farmbench/engine/protected-cultivation.ts:15-52`, `:106-115`, `:143-220`.
- Postharvest profiles/process: `src/farmbench/engine/postharvest.ts:14-59`, `:176-289`.
- Direct channels: `src/farmbench/catalog/data/markets/markets.json:43-100`.
- Direct handler: `src/farmbench/tools/registry/market-channels.ts:243-695`.
- Settled lot pricing: `src/farmbench/engine/market-sale-paths.ts:109-193`.
- Specialty identity chain: `src/farmbench/tools/registry/markets-specialty.ts:208-340`; gates in `src/farmbench/engine/specialty-contracts.ts:760-809`.
- Holding/forced NAV: `src/farmbench/engine/scoring.ts:450-472`, `:650-654`.

## Manual arithmetic checks

### Structure energy

Current managed greenhouse pays base $9 plus mode cost each Night because scheduler and labor both charge:

- closed: (900 + 800) × 365 = 620,500¢ = **$6,205**.
- heat: (900 + 2,400) × 365 = 1,204,500¢ = **$12,045**.
- vent: (900 + 400) × 365 = 474,500¢ = **$4,745**.

Unmanaged base-only greenhouse: 900 × 365 = 328,500¢ = **$3,285**.

### Transplant population on 40 acres

`populationFactor = min(1, cells / (seedRate × 40))`, with `cells <= 20,000`:

- pumpkin: `20,000 / (1.5 × 40)` → capped at 1.
- potato: `20,000 / (2,200 × 40)` = **0.22727**.
- dry bean: `20,000 / (105,000 × 40)` = **0.0047619**.
- sugar beet: `20,000 / (55,000 × 40)` = **0.0090909**.

### Catalog gross ceilings on 40 acres

- dry bean: `2,000 lb/ac × 40 × $0.35/lb` = **$28,000**.
- sunflower: `2,200 lb/ac × 40 × $0.25/lb` = **$22,000**.
- pumpkin: `25,000 lb/ac × 40 × $0.04/lb` = **$40,000**.
- potato: `550 cwt/ac × 40 × $12/cwt` = **$264,000**.

These are perfect catalog-ceiling values before quality, loss, price movement, input cost, capacity or weather. They are not expected yields.

### Unit-corrected postharvest contribution

Formula:

`net ¢/input kg = price ¢/kg × ((1 − trim) × (1 + premium) − 1) − (30 × labourMinutes + energyCents)`

The 30 factor is 1,800¢/hour ÷ 60 minutes. Line costs:

- wash/pack: `30 × 0.8 + 1` = **25¢/kg**.
- hydro cooler: `30 × 0.3 + 2` = **11¢/kg**.
- forced-air cooler: `30 × 0.25 + 3` = **10.5¢/kg**.
- grader/sizer: `30 × 0.4 + 1` = **13¢/kg**.

Dry bean at 35¢/lb = 77.16¢/kg; grader net = `77.16 × (0.96 × 1.22 − 1) − 13` ≈ **+0.21¢/kg**, before $5,000 capital. Other listed protected crops are negative for every line. Current code does not perform this conversion and therefore produces different, invalid margins.

### Starting lease

Catalog: `22,500¢/ac × 40 ac` = 900,000¢ = **$9,000/year**. Current code multiplies by 0.12: 108,000¢ = **$1,080/year** (`src/farmbench/engine/scenario.ts:319-321`).

## Committed runtime artifacts

`docs/reference/scripted-year-baseline.json` was read, not regenerated:

| Seed | Opening NAV | Terminal NAV | Profit | Profitable | Harvested lots |
|---|---:|---:|---:|---|---:|
| 1 | 21,134,000¢ | 20,663,327¢ | −470,673¢ | false | 1 |
| 2 | 21,134,000¢ | 22,017,993¢ | +883,993¢ | true | 1 |
| 3 | 21,134,000¢ | 22,645,275¢ | +1,511,275¢ | true | 1 |

The artifact's driver is `scripted_farm_year`, `standard`, 365 days, not the protected persona. `scripts/check-reference-year.ts` would recompute and compare hashes/values, but was not run.

## Historical runtime evidence consulted

- v3 recorded injected 1,000 kg potato processing → 970 kg grade-A lot and a 600 kg direct-CSA sale.
- v3 recorded owner-only humidity/degree-hour/energy changes and frost-gate behavior.
- v4 explicitly ran no new probe and relied on source/artifact verification.

These historical probes support that older versions could reach certain handlers. They do **not** establish current post-v4 behavior, especially for V5-G02–G04, and no injected state was treated as a legitimate 365-day farm result.

## Not verified / not run

- No seed-1 365-day protected farm trajectory.
- No actual weather, GDD, maturity, disease, yield, cash, ledger, NAV or bankruptcy result.
- No runtime confirmation of the fourth-day postharvest crash, duplicate IDs, unit margins, pumpkin activation refusal or energy totals; these are source-derived.
- No test suite, typecheck, lint, catalog check, reference check or `lat check`.
- No live provider or model evaluation.
- No implementation of proposed fixes.

## Final verification statement

The audit covers every section-3 stage and every requested dimension. The evidence is sufficient for a **not fully functional** source verdict, but not for a fixed-seed profitability claim. A future runtime verification must first fix V5-G01–G04, then execute a protected-pure 365-day driver through public tools and publish its artifact.
