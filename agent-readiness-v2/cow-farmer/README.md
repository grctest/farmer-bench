# Cow-farmer scenario readiness (v2 re-analysis)

## Scope

Audits FarmBench for one narrow strategy through a full 365-day season on the public tool surface: a dairy and/or beef cattle enterprise that buys its feed and sells only cattle products (milk, calves, culls, graded carcasses). Crop-sale, poultry, apiary, greenhouse, household and succession mechanics are out of scope except where they feed, house or carry cattle (forage, pasture, purchased feed, housing, manure).

This is a **re-analysis against the current code**. v1 (`agent-readiness/cow-farmer/`) is a historical record only; every finding below was re-derived from source and from fixed-seed (`seed: '1'`) dispatcher probes. Findings whose root cause was removed in the later fix passes are marked **FIXED**.

## Method

1. Read all non-test `lat.md/*.md` docs and the root `README.md`, with emphasis on `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/crops.md#Forage enterprise`, `lat.md/environmental-systems.md#Manure management`, `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/compliance-trade.md`, `lat.md/machinery-labor.md`, `lat.md/scoring.md` and `lat.md/agent-readiness.md` (all `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/` excluded).
2. Read `agent-readiness/implementation-status.md` (7 fix passes) and `CHANGELOG.md`.
3. Read all v1 cow-farmer stage docs for reference only.
4. Traced each public tool from registry entry to handler, engine system, ledger, inventory and observation.
5. Ran seed-1 probes through `createRun -> createSession -> invokeTool` (no model provider): a full 365-day financed-parlor dairy season, a sales/health/manure probe, and a feedlot-growth probe. Probe scripts live in `/tmp/opencode/probe-cow-farmer*.ts` (outside the repo).

## Bottom line (fresh)

**What works now.** The cattle season is no longer blocked: a financed-parlor, 20-cow dairy run with correct feed/water/collect/sale arguments reached day 365 with **no invariant crash** (v1 F1 fixed). Hay/forage quantities are integer-quantized. All five advertised `sell_product` cattle aliases now have a real lot source via `process_livestock` and settle (v1 F4 fixed). The advertised fallback schemas expose `inventoryLotId`, `quantityKg`, `quantityL`, `species`, `head`, `focus` (v1 F2/F9 fixed at the schema boundary). Husbandry fee cash/ledger postings, duplicate notice ids, genetics ledger cap (400), provider prompt guidance and owner-only night passes are all fixed and regression-tested. Milk collection/sale, health programmes, diagnostics, financing and manure storage/haul/apply mutate real state.

**What breaks now.** The central cow-calf loop is still unreachable in one season: `daysSinceBirth` advances 4x/day, purchased cattle hit `REBREEDING_TOO_SOON`/`BREEDING_NOT_READY`, gestation is 283 days, colostrum reserve is never seeded, and the `parturition` item is never consumed (F3). Calibrated dairy economics remain dead constants; the SCC/component multiplier is applied twice; tank ambient is not weather-driven (F5, F18). There are no calving/dry-off/tank/feed-reserve/housing alerts, `get_herd_status` hides lactation/gestation, and the observation's four opportunity slots are crop-first, so a cattle-only agent never sees a herd lever (F10, F11, N1). `hoof_trim` sessions can be paid for but never completed (F14). MMP animal units ignore the herd (F17); `send_to_processing` still bypasses processor capacity/fees/standstill (F7/F19). Profitability is unproven: the full-year probe ended at NAV 26,518,576c vs an opening 27,486,000c (**about -$9,674**), with herd head falling 20 -> 10; there is no profitability floor.

## Findings at a glance

Severity: **Critical** blocks the season or core loop; **High** major advertised capability dead/misleading; **Medium** partial/dead mechanics or hidden state; **Low** schema/doc drift with small agent impact.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | FIXED | Winter stored-forage quantities now integer-quantized; 365-day run completes |
| F2 | High | FIXED | Feed/water/order keys exposed in fallback schemas; legacy `lot_id` alias still not mapped |
| F3 | Critical | still-open | No calving/colostrum/rebreeding in-year; age clock 4x/day; `parturition` dead |
| F4 | Critical | FIXED | `process_livestock` mints all cull/meat/carcass lots; every `sell_product` alias settles |
| F5 | High | still-open | Calibrated Wood curve / Class III / SCC bands only re-exported, never used live |
| F6 | High | partially-fixed | Feedlot gain now accrues in herd detail; beef-cow growth and carcass payout uncalibrated |
| F7 | High | still-open | `send_to_processing` pricing/gates fixed, but capacity/fees/commission/standstill bypassed |
| F8 | High | still-open | Most livestock mutation tools still lack `available`/`prerequisite` gating |
| F9 | High | FIXED | Fallback schemas now merge shared handler keys into every tool |
| F10 | High | still-open | No dairy/calving/dry-off/tank/feed/housing alerts; `get_herd_status` hides lactation |
| F11 | High | still-open | `get_profit_levers` has no milk/parlor/cull/processing lever |
| F12 | Medium | still-open | `dailyMortality` reachable only from a superseded stub |
| F13 | Medium | still-open | Vaccine-fridge efficacy reported but never reaches coverage |
| F14 | Medium | still-open | `hoof_trim` herd-work session bookable, not completable |
| F15 | Medium | still-open | `FEED_PHASES` has no importers; cattle phase inert |
| F16 | Medium | still-open | `checkRotation`/`grazePaddock` dead; `rotate_pasture` does not deplete destination forage |
| F17 | Medium | still-open | MMP AU from fixed facilities, never from live herd; no writer tool |
| F18 | High | still-open | Component/SCC multiplier applied at collect and sale; tank ambient not weather-driven |
| F19 | Medium | still-open | Movement certificate/standstill do not gate `sell_product`/`send_to_processing` |
| F20 | Medium | still-open | Residue fine provisional; residue vs sale species maps disagree |
| F21 | Medium | still-open | Dead/duplicate helpers (`advanceGestation`, `replacementRate`, etc.) |
| F22 | Medium | still-open | `realism_v1` per-tick cost makes a 365-day agent season impractical (not re-benchmarked) |
| L1 | Low | still-open | Parlor gate ignores 28-day delivery lead time |
| L2 | Low | still-open | Robotic milker `minScale:60` > 40-head dairy cap |
| L3 | Low | still-open | `manage_markets weight` accepts only `cattle`/`hog` |
| L4 | Low | still-open | `get_herd_health_status` bare call returns empty healthy-looking result |
| L5 | Low | partially-fixed | Engine README now describes MMP as implemented; prompt 13 still names `get_market_status` |
| N1 | High | NEW | Observation caps opportunities at 4 crop-first slots; herd/health levers never shown |
| N2 | Medium | NEW | Dairy herd attrition (20 -> 10 head) in a fed, watered 365-day run |
| N3 | Low | NEW | `lactationDay` keeps advancing past dry-off to 363 while production stops |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3. Reproduction | [stage-3-reproduction.md](stage-3-reproduction.md) |
| 4. Feeding and health | [stage-4-feeding-and-health.md](stage-4-feeding-and-health.md) |
| 5. Milk and growth | [stage-5-milk-and-growth.md](stage-5-milk-and-growth.md) |
| 6. Manure and compliance | [stage-6-manure-and-compliance.md](stage-6-manure-and-compliance.md) |
| 7. Sale | [stage-7-sale.md](stage-7-sale.md) |
| 8. Profit | [stage-8-profit.md](stage-8-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

Each stage doc follows: **intended behavior (lat.md) -> works now -> broken/missing now (source + probe evidence) -> exact fixes**.
