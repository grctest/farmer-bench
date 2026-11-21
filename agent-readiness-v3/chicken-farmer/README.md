# Agent readiness re-analysis (v3) — the chicken farmer (layers / broilers)

A fresh, current-source audit of whether an AI agent running **only** a layer and/or broiler enterprise can operate a coherent 365-day season through FarmBench's public tool surface. Findings were re-derived from current code and seed-1 dispatcher probes; the v1 and v2 folders were read for context only and were not copied.

## Scope

- In scope: the four-phase / 365-day clock, the public tool registry and dispatcher, buying chicks/layers/broilers and feed, housing capacity, `manage_poultry`, daily care, health and withdrawal, egg accrual and lighting/molt, the egg / spent-hen / meat-chicken sale paths, and NAV.
- Out of scope: cows, bees, orchards, greenhouse, grain production except buying feed, large-machinery tech trees, the farmer's home life, and succession. Owner fatigue counts only as an operational capacity constraint.

## Method

1. Read all non-test `lat.md/*.md` docs plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), then the v1 and v2 chicken-farmer folders for reference.
2. Adopted an agent's perspective: `createRun({ seed: '1' })`, `createSession`, and tool calls via `invokeTool` (no live provider), advancing three interactive phases plus `end_day` per simulated day.
3. Traced every stage in the prompt for **exposed / reachable / functional** status, verified named source symbols in the current tree, and ran targeted seed-1 probes for orientation, acquisition, hatchery, daily care, health/withdrawal, production, sales, and a full 365-day layer-only run.
4. Re-derived every v1/v2 finding against current code; NEW items are CF-18 onward.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. Probe results are reported as observations, not citations.

## Bottom line (FRESH — v3)

The poultry seam is now **registered, schema-complete, reachable on owner-only farms, wired into the live daily tick, and settles real cash**. Every money/crash defect from v1 and every locally implementable v2 finding is verified fixed in the current tree. A solo chicken farmer can, on seed 1, discover the tools, buy birds and feed, register a cycle, hatch chicks at Night with no worker, place/raise/light/egg-collect, treat with a real withdrawal gate, sell eggs, mint catalog-priced spent-hen lots, and send birds to processing at correct per-head prices within processor slot capacity.

Two things still block a *correct, profitable* year:

- **NEW HIGH (CF-18): registering the opening mature layer flock zeroes its egg output.** `registerPoultryCycle` seeds an empty batch list, and the live tick gates all layer output on a batch in `laying` phase. The only route to `laying` is hatch (21 d) + rear (126 d) = 147 days. Seed-1 probe: 6 fed days yielded 234.6 eggs unregistered vs 0 registered. The full cycle does work once completed (batch reached `laying` on day 152; 0 eggs during rearing; ~98 eggs/day after lay).
- **CF-15 still open: no profitable poultry-only year on seed 1.** A 365-day layer-only run ended at cash 4,018,077¢ (start 10,000,000¢; −5,981,923¢) and terminal NAV 21,535,968¢ vs opening 26,586,000¢ − a ~50.5k¢ loss. Registering the flock made it worse (−6,425,455¢ cash). This is the unresolved fixed-cost/yield calibration decision, not an agent-skill gap.

Three low/advisory residuals remain: a dead `mortalityCheck`/`dailyMortality` live path (CF-19), an incomplete text argument cheat-sheet (CF-20), and documentation drift in `lat.md` (CF-21, outside this audit's write scope).

Verdict: the narrow chicken strategy is **end-to-end operable and correctly settled** but **not yet a profitable playable path**, and an agent that follows the documented "register your flock" step is actively penalized by a 147-day production blackout.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CF-1 | Critical | FIXED | Fallback schemas merge common handler keys; `manage_poultry`/`buy_livestock`/`manage_livestock` expose their real arguments. |
| CF-2 | Critical | FIXED | Owner-only Night passes run hatchery/layer seams; a 200-egg batch hatched (191) on day 22 with no worker. |
| CF-3 | Critical | FIXED | `send_to_processing` pays per head × headCount; layers at `spent-hens`; 10 head → 1,500¢ base. |
| CF-4 | Critical | FIXED | Withdrawal enforced on `send_to_processing` and `process_livestock` (`WITHDRAWAL_BLOCKED`, 48 ticks). |
| CF-5 | High | FIXED | `DAILY_COLLECT_PRODUCTS` blocks egg→spent-hen relabeling. |
| CF-6 | High | FIXED | `process_livestock` mints a catalog-priced `spent-hens` lot that `sell_product` settles into cash. |
| CF-7 | High | FIXED | Genetics ledger cap 400 matches the invariant; 1,000-head buy succeeds. |
| CF-8 | High | FIXED | Two same-day input orders use unique notice ids; 22-day hatch run had no crash. |
| CF-9 | High | FIXED | Lay multiplier now scales daily accrual, not the stored egg pool; no nightly decay. |
| CF-10 | High | FIXED | Rearing pullets produce zero eggs; verified PU=0 through day 150, eggs appear at lay. |
| CF-11 | Medium | FIXED | Both buy and place resolve housing and call `checkHousingCapacity`. |
| CF-12 | Medium | FIXED | Poultry profit lever, `HerdObservation.productUnits`, and hatch/molt/shell/light alerts present. |
| CF-13 | Medium | FIXED | Calibrated FCR wired into the live tick via `CALIBRATED_SPECIES_BY_ID`. |
| CF-14 | Medium | FIXED | Prompt states reflection → `end_day` and round budgets. |
| CF-15 | Medium | still-open | No profitable poultry-only year on seed 1; needs economic calibration/product decision. |
| CF-16 | Low | FIXED | `processorDeliverySlots` enforced in `send_to_processing`. |
| CF-17 | Low | FIXED | Egg shell quality multiplier reaches sale price. |
| CF-18 | High | NEW | Registering a mature layer flock zeroes egg output until a 147-day hatch+rear cycle completes. |
| CF-19 | Low | NEW | `mortalityCheck`/`dailyMortality` are documented superseded stubs, not the live mortality path. |
| CF-20 | Low | NEW | Text `CORE_TOOL_ARGUMENTS` cheat-sheet omits livestock/poultry/sale arguments. |
| CF-21 | Low | NEW | `lat.md` drift: stale layer-program description, omitted poultry tool groups, old `manage_species_detail` name. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_herd_status`, care-due reasons, `get_profit_levers`, observation alerts, poultry seam discovery |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition — `buy_livestock`, `order_input`, housing capacity |
| [stage-3-setup.md](stage-3-setup.md) | Setup — `manage_poultry register/set_eggs/place/light/molt/status`, Night hatchery |
| [stage-4-daily-care.md](stage-4-daily-care.md) | Daily care — feed/water/collect, species chores, predation, bedding and welfare |
| [stage-5-health-and-breeding.md](stage-5-health-and-breeding.md) | Health and breeding — vaccination/treatment, withdrawal, herd work, shop, sale gates |
| [stage-6-production.md](stage-6-production.md) | Production — pullet-to-lay timing, photoperiod/molt, shell quality, egg units |
| [stage-7-harvest-and-sale.md](stage-7-harvest-and-sale.md) | Harvest and sale — `sell_product` aliases, processing, processor slots, grade/settlement |
| [stage-8-profit.md](stage-8-profit.md) | Profit — 365-day NAV/cash result on fixed seeds |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status, exact file/symbol fixes |

## Severity legend

- **Critical** — makes a documented core action unusable, crashes the run, or mis-settles money.
- **High** — blocks a correct/profitable poultry year or corrupts a core production mechanic.
- **Medium** — a survivable gap: drift between intent and code, or unresolved calibration.
- **Low** — minor contract/documentation drift with little practical impact on a poultry season.
- **Status FIXED** — verified closed in current source, with seed-1 probe evidence where relevant. **still-open** — reproduced or confirmed present now. **NEW** — raised for the first time in this re-analysis.
