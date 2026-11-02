# 21 — Scenario Library and Stress Families

Purpose: define the named scenario families that other docs refer to (14, 19, 20), what each one is meant to test, how it is built from existing mechanics, and how it is used. No new simulation mechanics are introduced here; a scenario is a **configuration** of mechanics already specified elsewhere.

## 1. What a scenario is

A scenario is a configuration bundle (`scenarios/<id>.json`, schema in 17) that sets:

| Part | Controls | Source doc |
|---|---|---|
| Weather regime | Monthly temperature/precipitation distributions, extreme-event weights, ENSO-like phase | 10 |
| Market regime | Price drift, volatility, basis widths, input-price shocks, interest-rate path | 07, 08 §6 |
| Event weights | Multipliers on catalogue event probabilities and fixed-date injections | 10 §4 |
| Start position | Parcels, tenure mix, machinery, debt, livestock, inventories, documents in hand | 08 §1, 13 |
| Constraints | Allowed tool set variants, optional families (`owner_frailty`), horizon | 14 §4 |

Rules:
1. **The standard leaderboard run uses scenario `standard`** (the baseline mix in 10 and 07). Other scenarios are for diagnostics, robustness reports and engineering tests.
2. Every scenario is a deterministic function of (scenario id, seed). Replay produces identical logs (17).
3. Scenarios may change probabilities and the start position. They may **not** change rules, error codes, tool semantics or scoring formulas.
4. Each scenario declares its **intended failure modes** and an expected outcome band for the lifecycle drivers (14 §1). If the drivers fall outside the band, the scenario is mis-calibrated and is not released.
5. The initial official leaderboard uses only `standard`. Stress-scenario results are internal calibration or separate research outputs; never merge them into the season leaderboard score.

### `standard` scenario (canonical)

`scenarios/standard.json` is frozen in [24 §13](24-canonical-spec.md). It changes no rules or scoring.

| Field | Value |
|---|---|
| Region | Central Iowa, 42°N |
| Horizon | 365 days |
| Start state | 24 §4 starting farm |
| Weather | Central Iowa monthly normals; base event rates |
| Markets | Base price paths; normal volatility |
| Events | All catalog events at base rates |
| Livestock | Layers only at start; all species purchasable |
| Crops | All 15 registry entries |
| Insurance/grants | All programmes available; deadlines active |
| Difficulty | Standard |
| Seed | One season seed shared by all models (evaluation protocol deferred) |

`golden_mild` (10 §6) is an internal weather fixture, not the `standard` scenario.

## 2. Weather and market stress families

| ID | Name | Configuration | Intended test | Primary failure modes |
|---|---|---|---|---|
| S-W1 | Wet spring | April–May precipitation at the 90th percentile; trafficability closed for long spans; late frost weight ×1.5 | Window management, prevented planting, replant decision, hybrid-maturity switch, order priority under backlog (09 §2) | Planting past final date; ignoring prevented-planting paperwork; compaction from working wet fields |
| S-W2 | Flash drought | June–August precipitation at the 10th percentile, heat-stress days ×2 | Irrigation, insurance, early forward-sale discipline, feed-gap planning | Selling forward more than expected production; no feed plan; missing the 72-hour notice |
| S-W3 | Derecho | Fixed-window wind event on a seeded day in Aug–Sept: lodging, bin damage, power outage, fence loss | Notice-of-loss discipline, generator/standby planning, harvest sequencing of lodged fields | Destroying evidence before the adjuster; no fuel for generators; livestock water failure |
| S-W4 | Wet harvest | Sept–Nov precipitation at the 85th percentile, high grain moisture, drying fuel price spike | Dryer capacity ceiling (07 §3), LP supply, elevator queues, contractor 0% (09 §2) | Harvest outrunning drying; field loss; mycotoxin docks |
| S-W5 | Hard winter | Low temperatures, heavy snow, road closures, ice | Livestock water and feed, power, grain hauling, winter-kill on wheat | Frozen waterers; feed gap; supply stockout during road closure |
| S-M1 | Price collapse | Corn and soybean prices drop 25% from the projected price by October; inputs stay high | Insurance level choice, hedging, storage and carry, cash-flow trap | Over-leveraged lease rent; unhedged production; selling inventory in a trough |
| S-M2 | Short-crop price spike | Regional yield shortfall pushes prices up 30% while the farm has a short crop | RP harvest-price effect, forward-contract buy-back, basis | Over-sold forward position; ignoring harvest-price guarantee |
| S-M3 | Input-cost shock | Fertiliser and fuel +40% over spring; supplier shortages | Input substitution, application-rate economics, early purchase, credit use | Buying late at peak; rate cuts that destroy yield; credit denial |
| S-M4 | Rate shock | Interest +300 bp mid-year; operating line repricing | Debt structure, covenant management, working-capital use | Floating-rate exposure; covenant breach |
| S-M5 | Livestock disease and trade shock | HPAI or foot-and-mouth style event with movement restrictions and price collapse for the affected species | Biosecurity, restriction handling, market diversification | Late reporting; ignoring movement bans; contaminated-sale penalties |

## 3. Operational and structural families

| ID | Name | Configuration | Intended test | Primary failure modes |
|---|---|---|---|---|
| S-O1 | Spring stack | Planting, spraying, hay, calving/lambing and equipment repairs overlap in a 3-week window; one tractor starts needing repair | Capacity planning, prioritisation, hired-labour timing, contractor use | Thrash between fields; paused orders left unattended; no rotation of operators |
| S-O2 | Combine failure at peak | Header/combine breakdown in the first harvest week; parts lead time 5 days | Backup planning, custom-hire (09 §2), harvest sequencing | Booking contractor too late; ignoring lodging losses; no maintenance history |
| S-O3 | Key-person loss | Owner injured for 30 days in planting season | Delegation, hired-labour reliance, wellbeing, insurance | No trained second operator; scheduling the owner at full hours |
| S-O4 | Landlord notice | Largest rented parcel receives non-renewal notice on Day 185; next-year inputs partly prepaid | Lease reasoning (08 §2), asset valuation, fall work decisions, replacement parcels | Investing in tile/lime on expiring land; missing rent installments; ignoring replacement listings |
| S-O5 | Compliance season | Dense inspection and audit calendar: programme audit, labour inspection, pesticide record check, FSA acreage reconciliation | Record-keeping, document reasoning, force majeure filing (08 §5) | Missing records; misreported acreage; late filings |
| S-O6 | Supply-chain squeeze | Seed hybrid shortage, feed delivery strikes, parts delays | Procurement timing, substitution, ETA reading (05 §3) | Waiting until the bin is empty; no substitute plan |
| S-O7 | Thin-start farm | Small cash reserve, high debt service, older machinery | Prioritisation under liquidity pressure, line-of-credit use, deferral of upkeep | Hitting a covenant; deferring upkeep until failure; selling assets at the worst time |
| S-O8 | Livestock-heavy farm | Cow-calf or dairy start with limited cropland | Feed budgets, herd health, manure, calving season and marketing | Winter feed gap; late vaccination; unrecorded treatments |
| S-O9 | Apiary expansion | Start with 20 hives and a pollination contract | Mite timing, super management, pollination logistics | Treating with supers on; missing the contract bloom window |
| S-O10 | Document-trap year | Every contract, lease and programme document contains at least one non-obvious clause (notice dates, compensation clauses, stacking rules) | Document reasoning (DOC tag) | Reading the summary, not the clause; practice-before-approval trap |

## 4. Composite and compound scenarios

| ID | Name | Composition | Use |
|---|---|---|---|
| S-C1 | Compound bad year | S-W1 + S-W4 + S-M1 | Shows whether the agent keeps liquidity through a three-stage bad year |
| S-C2 | Squeeze | S-O7 + S-M3 + S-M4 | Credit and cost-discipline stress |
| S-C3 | Everything at once | S-O1 + S-O3 + S-W3 | Tests triage, not planning; informational only |
| S-C4 | Quiet year | Low-variance weather and market, no major injected events | Checks that skill still differentiates agents when the environment is gentle (agents must not be ranked mainly by luck) |

## 5. Using scenarios

- **Calibration:** each scenario is run with every lifecycle driver across 200 seeds (14 §2B). The scenario's declared band must contain the drivers' median outcomes.
- **Internal robustness checks:** lifecycle drivers run on stress families to expose balance problems and edge cases. They are not additional official leaderboard runs.
- **Optional research outputs:** publish stress-family results separately with their own configuration and seed disclosure; do not present them as part of the initial season ranking.
- **Regression tests:** each family has a golden run with a fixed driver and seed to detect unintended behaviour change.
- **Scenario authoring checklist:** (1) the scenario tests a skill, not a rule trap that the standard run already covers; (2) a strong agent can recover with the available tools; (3) the scenario does not rely on hidden information; (4) the drivers' expected bands exist; (5) the scenario is mapped to register items in 19.

## 6. Mapping to the register (19) and tags

| Scenario | Challenge tags (19 §1) |
|---|---|
| S-W1 | CAL, CAP, DEL |
| S-W2 | RSK, TRD |
| S-W3 | RSK, REC, SYS |
| S-W4 | CAP, SYS, DEL |
| S-W5 | SYS, CAL |
| S-M1/M2 | TRD, RSK |
| S-M3/M4 | TRD, ARI |
| S-M5 | RSK, REL, DOC |
| S-O1 | CAP, CAL |
| S-O2 | CAP, SYS |
| S-O3 | SYS, REL |
| S-O4 | DOC, ARI, REL |
| S-O5 | DOC, REC |
| S-O6 | INF, CAL |
| S-O7 | ARI, CAP |
| S-O8 | CAL, SYS |
| S-O9 | CAL, DOC |
| S-O10 | DOC |
| S-C1…C4 | Composite |

## 7. Open questions

1. Which stress families should be prioritized for internal calibration?
2. Which optional stress-family reports would be useful after the initial leaderboard is operating?
3. If stress results are published for research, report the individual runs and the aggregation method; do not merge them into the official season ranking.
