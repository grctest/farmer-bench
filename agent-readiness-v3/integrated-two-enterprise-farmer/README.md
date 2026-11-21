# Agent readiness review v3 — the integrated two-enterprise farmer (cross-domain seams)

## Scope

This folder audits whether an AI agent can run **exactly two linked enterprises** through FarmBench's public tool surface over a full 365-day season. The question is not whether cattle, crops, or bees work alone — it is whether the **seams between two domains** carry feed, pollination, nutrients, work capacity, and cash end-to-end. Two loops are traced in parallel:

- **Cattle + crop forage:** `forage/pasture → hay lot → herd ration → manure → soil nutrients → two sale lots`
- **Bees + crop pollination:** `establish/place → pollinationFactor → crop yield → honey lot → two sale lots`

Household life, succession, retirement, a third enterprise, and deep managerial hierarchies are out of scope. This is a genuine re-analysis derived from **current source** and seed-1 dispatcher probes; v1/v2 line numbers were not trusted. Reference folders `agent-readiness/` and `agent-readiness-v2/` were read for context only. Separate from those folders so fixed-seed runs do not clobber each other.

## Method

1. Read every non-test `lat.md/*.md` doc and the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`. Gave extra attention to `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`, `lat.md/state-seams.md`, `lat.md/state-model.md`, `lat.md/simulation.md`, `lat.md/scheduler.md`, and `lat.md/tool-catalog.md`.
2. Read the v1 and v2 audit folders for this scenario for reference only; re-derived every status from current code.
3. Adopted the persona and used the public dispatcher with fixed seed `1` (`createRun({ seed: '1' }) → createSession → invokeTool`). No live model provider was invoked. Probes covered orientation, `buy_livestock` (feedlot + `beef_cow_calf`), `manage_bees establish/place`, `manage_pasture assign/cut`, `manage_livestock feed` (home-grown auto-select), `apply_manure` (feedlot and beef → soil), `get_observation`, `plant_field` work-order tagging, pure pollination-math checks, honey harvest-to-sale after nectar season, and `get_action_capacity`.
4. Traced all seven stages of prompt section 3, checking exposed / reachable / functional (real state mutation and settlement, not no-op/notice-only), and verified every section-4 source file and symbol.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`; all were checked against the current tree.

## Fresh bottom line

The two-enterprise loop is **now substantially wired and functional end-to-end through the public tool surface at seed 1**. Every v1 critical blocker and the v2 critical/high seam defects have been fixed in later remediation passes and are verified here:

- **Schemas carry seam arguments**; the two-domain calls are expressible (IE-1 FIXED).
- **Night automation state survives the carry-over rebuild** — the Night block now derives from `working`, not the pre-automation `state` (`src/farmbench/engine/scheduler/index.ts:1009,1015,1084`) (IE-2 FIXED).
- **Beef manure reaches soil** — `beef_cow_calf` maps to `beef_solid_feedlot` (`src/farmbench/engine/manure-application.ts:104`); a seed-1 probe returned `OK` and soil N rose `52.5 → 81.757` (IE-3 FIXED).
- **Forage→ration is state-driven** — `homeGrownRationComponents` (`src/farmbench/engine/livestock-ration.ts:137`) is auto-selected by `feedLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:278`); a probe cut a `L-PASTURE-*` hay lot and fed a herd without passing a lot id, moving `feedReserveKg 0 → 50` with `OK` (IE-5 FIXED). Cover days now use species daily allowances, not the old 0.03 constant.
- **Honey grade reaches cash** — harvest prices the lot with the grade multiplier and sale applies `honeyQualityMultiplier`; a seed-1 probe harvested a grade-A lot (`valueCents 8000`) and sold it for `netRevenueCents 7980` (IE-6 FIXED).
- **Pollination is graded and multi-crop** — `pollinationForageWeather` (`src/farmbench/engine/agronomy.ts:102`) and `forageWeatherFactor` (`src/farmbench/engine/bees.ts:437`) replaced the binary rain switch; 15 sensitive crops are listed; contract hives now count toward on-farm yield.
- **Shared capacity and fair arbitration are real** — `get_action_capacity` reported `machines:10`; work orders carry `domain`/`enterpriseId` and `sortWorkOrders` round-robins across enterprises within a priority band (`src/farmbench/engine/scheduler/work-orders.ts:244,1085`); a probe created `WO-001:plant:dom=crop:ent=F-001` (IE-4a/4b largely FIXED).
- **Observation is legible for two domains** — `domains` and `capacity` blocks plus work-order arbitration fields are present (`src/farmbench/engine/observe.ts:450,452,269,834`) (IE-12 FIXED).
- **`manage_livestock feed` commits cleanly** — returns `OK` with the hazard in `data` (`src/farmbench/tools/livestock/registry-livestock.ts:501-520`) (IE-15 FIXED).

No seed-1 probe raised an invariant failure; both enterprises coexist across the season. What still prevents calling this a profitable, proven-playable two-enterprise persona:

- **IE-8 (High, STILL-OPEN):** the published reference year is unprofitable on every fixed seed (seed 1 `profitCents: -5,634,594`; `docs/reference/scripted-year-baseline.json:16-24`), and only `noop_loop` / `scripted_farm_year` ship — there is **no two-enterprise driver or baseline**. Profitability needs external cost/yield calibration (a product/data decision, not a locally implementable fix).
- **IE-13 (Medium, STILL-OPEN):** the canonical opening still pre-seeds a 60-head layer herd `H-001` (`src/farmbench/engine/scenario.ts:113-126`); there is no clean two-enterprise opening or divest-enterprise tool.
- **IE-10 (Medium, STILL-OPEN):** one-tick cross-domain lag remains — the scheduler reads `field.trafficable` before agronomy writes it, and livestock/apiary run after agronomy in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-35`).
- **Residuals:** livestock chores still bypass work orders (IE-4b remainder); `autoResumePlan` is called but only counted as telemetry (new IE-17); per-tick invariant validation is still night-only by default (new IE-18); minor dead code (IE-14).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| IE-1 | Critical | FIXED | Provider fallback schemas carry seam args; cross-domain calls expressible |
| IE-2 | Critical | FIXED | Night automation effects survive carry-over rebuild (`working`, not `state`) |
| IE-3 | Critical | FIXED | `beef_cow_calf` → `beef_solid_feedlot`; beef manure mutates soil N (probe) |
| IE-4a | High | FIXED | Capacity state-derived (`capacityResourcesForState`); probe `machines:10` |
| IE-4b | High | PARTIAL | Work orders now tagged + enterprise-fair arbitration; livestock chores still bypass scheduler |
| IE-5 | High | FIXED | Forage→ration auto-selects home-grown lot; species-based cover days (probe) |
| IE-6 | High | FIXED | Honey grade reaches harvest lot value and sale cash (probe grade A → 7980 net) |
| IE-7 | High | FIXED | Graded pollination weather, 15 crops, contract hives counted on-farm |
| IE-8 | High | STILL-OPEN | Reference still unprofitable every seed; no two-enterprise driver/baseline |
| IE-9 | Medium | PARTIAL | Compost N + real cost + calibrated manure seeding fixed; haul-sale lot & feed-sale residual |
| IE-10 | Medium | STILL-OPEN | Trafficability consumed before produced; livestock/apiary tick lag |
| IE-11 | Medium | PARTIAL | Resume plan called, domain validator composed, real forecast; validation night-only + resume not applied |
| IE-12 | Medium | FIXED | Observation `domains`/`capacity` + work-order arbitration fields |
| IE-13 | Medium | STILL-OPEN | Canonical opening pre-seeds layer herd; no two-enterprise opening/divest tool |
| IE-14 | Low | PARTIAL | `depleted` now set; `storedQuantityByUnit` productId-blind and dead zone-manure remain |
| IE-15 | Medium | FIXED | `feed` returns `OK` with hazard in `data`; no false failure envelope |
| IE-16 | Medium | NEW | Contracted hives no longer reserved from owner-field yield — double-count risk |
| IE-17 | Low | NEW | `autoResumePlan` decisions counted as telemetry, not applied to work orders |
| IE-18 | Low | NEW | Per-tick invariant validation night-only by default (`FARMBENCH_VALIDATE=always` opt-in) |
| IE-19 | Low | NEW | Compost nutrient credit hardcodes `beef_cow_calf` regardless of feedstock species |

Status legend: **FIXED** — re-verified in current source/probe; **PARTIAL** — sub-items fixed, remainder listed; **STILL-OPEN** — re-verified as broken or blocked by external data/product decision; **NEW** — surfaced in this v3 pass.

Severity legend: **Critical** — the agent cannot express or complete the two-enterprise loop; **High** — the loop runs but a seam, arbitration path, or settlement is broken or unproven; **Medium** — correctness/legibility gaps that degrade decisions; **Low** — dead code, advisory, or doc drift.

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — both domains in reads, alerts, active domains, capacity |
| [stage-2-shared-input.md](stage-2-shared-input.md) | Shared input — hay into ration / hives into `pollinationFactor`; does the receiver read it? |
| [stage-3-partner-enterprise-work.md](stage-3-partner-enterprise-work.md) | Partner work — feeding, care, health, work orders, real shared capacity |
| [stage-4-return-flow.md](stage-4-return-flow.md) | Return flow — manure/compost → soil nutrients, honey → graded sale lot |
| [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) | Work-order interaction — plant/harvest vs chores, carry-over, overdue, starvation |
| [stage-6-sales.md](stage-6-sales.md) | Sales — two outputs, two lots, independent cash settlement |
| [stage-7-profit-and-invariants.md](stage-7-profit-and-invariants.md) | Profit and invariants — full-season coexistence, fixed-seed outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status, NEW findings, exact file/symbol fixes |
