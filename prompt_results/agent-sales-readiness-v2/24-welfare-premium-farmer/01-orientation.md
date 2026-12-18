# Stage 1 - Orientation

**Question:** does `buildObservation` show the welfare score, the 65/50 thresholds and the sale terms *before* marketing?

## What the docs promise

- `lat.md/livestock-systems.md#Welfare and husbandry`: "Welfare scores affect premiums", with `WELFARE_MINIMUM_STANDARD` = 50 as the no-discount floor, `WELFARE_PREMIUM_FLOOR` = 65 and `WELFARE_MAX_PREMIUM` = 0.08, bands stepping at 85/65/50/30.
- `lat.md/tools.md#Observations`: the observation is the agent's full view of farm truth; every projected number states its basis through `ObservationBasis`, and herd records carry a typed detail projection assembled by `herdDetailView`.
- `lat.md/compliance-trade.md#Perception schemas and observation`: observations and alerts expose the gates settlement enforces.
- `lat.md/livestock.md#Herds`: `get_herd_status` publishes ledger-derived care ages, the neglect flag and reasons from `careStatus`.

## Trace (tool surface -> engine)

1. `src/farmbench/engine/observe.ts#buildObservation` -> `herds.map(...)` at `observe.ts:4443` -> `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (`observe.ts:4446`).
2. `herdDecisionProjection` (`observe-alerts.ts:4146`) computes `herdWelfare(state, herd)` and returns `welfare: { score, band, premiumMultiplier, eligible, components, issues }` (`observe-alerts.ts:4198-4216`).
3. `buildObservation` merges that decision into each herd (`observe.ts:4470-4479`) and then runs `herdDetailView` (`observe.ts:4479`); `herdDetailView` copies `herd.welfare` only when present (`src/farmbench/engine/observe-views.ts:4056`).
4. The welfare certification card is `src/farmbench/engine/observe-views.ts#welfareCertificationView` (`observe-views.ts:1102`), wired into the observation at `observe-views.ts:5339` and `6048`. It reads the catalog definition (`premium_pct: 8`), the enrolled application, processor outlets and per-herd `score/band/meetsStandard/premiumMultiplier/issues`.
5. The explicit read tools are `get_welfare_report` (`src/farmbench/tools/registry/animal-care.ts:878-918`, returning `herdWelfare` or `farmWelfare` plus `careDutyCoverage`) and `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:137`, publishing `careStatus` at `foundation.ts:488` and housing welfare points at `foundation.ts:502`).

## What works

- Score, band, premium multiplier, eligibility and the component breakdown are all published per herd in the observation, and the 8% welfare certification card with processor outlets is present.
- Probe P1 (seed 1, day 1): H-001 reports `{score:80, band:'good', premiumMultiplier:1.034, eligible:true}` and the certification card reports `premiumPct:8`, `processorOutlets:[prairie_processing, county_custom_processing]`, `recordCount:0`.
- The numbers are derived from the same `herdWelfare` the sale paths call (`src/farmbench/engine/livestock-welfare.ts#herdWelfare`), so the desk and settlement cannot disagree on the score.

## What is broken or missing

### Finding F8 (Low) - the 65 and 50 thresholds are never published on the tool surface

`WELFARE_PREMIUM_FLOOR` is defined at `src/farmbench/engine/livestock-welfare.ts:24` and used only inside `welfarePremiumMultiplier` (line 84) and `meatChickenGrade` (`src/farmbench/engine/livestock-processing.ts:917`). `WELFARE_MINIMUM_STANDARD` is defined at `src/farmbench/engine/livestock-constants.ts:8` and re-exported at `livestock-welfare.ts:21`. Neither constant is included in `WelfareReport` (`livestock-welfare.ts:38-56`), `herdDecisionProjection`, `get_welfare_report`, or the observation. Probe P1 searched the serialized observation for `premiumFloor`, `minimumStandard`, `welfareFloor` and `WELFARE_PREMIUM`: all absent.

An AI agent sees `eligible: true` and a band word, but cannot tell that 65 is the point where the premium starts or 50 is the hard processor floor without reading source or `lat.md`. It also cannot see the multiplier *curve*, so it cannot estimate the marginal value of the next care action.

**Fix:** add `premiumFloor: WELFARE_PREMIUM_FLOOR`, `minimumStandard: WELFARE_MINIMUM_STANDARD`, `maxPremium: WELFARE_MAX_PREMIUM` to `WelfareReport` (`livestock-welfare.ts:38-56`, populated at 207-223) and publish them from `get_welfare_report` (`animal-care.ts:884-918`) and the welfare detail in `herdDecisionProjection` (`observe-alerts.ts:4198`). Optionally publish a small `multiplierCurve` table.

### Related (Low) - the `procedure` component is on a different scale from its siblings

`herdDecisionProjection.components` mixes point scores (space 25, housing 20, health 20, ...) with `procedure: welfare.procedureScore`, which is the raw 0..1 `husbandryProcedureScore` (`livestock-welfare.ts:195-196`, `observe-alerts.ts:4212`). Probe P1 shows `procedure: 0.5` next to `space: 25`. An agent comparing components will read the procedure term as 50x smaller than it is (its actual contribution is `(score - 0.5) * 6`, i.e. -3..+3).

**Fix:** publish `procedurePoints` (the actual contribution) in the observation components, or label the field `procedureScore01` and add the points beside it.

### Partial - pre-sale sale terms exist for animals but not for products

- Live-animal terms: the observation's `culls` slice publishes `readQuoteCentsPerHead` and the enabling tool (`src/farmbench/engine/observe-views.ts:1554-1587`), but that quote omits both the procedure and welfare multipliers that `manage_livestock action:sell` applies (see stage 7 / F7).
- Product terms: there is no pre-sale quote for `sell_product` livestock products. `get_market_channels` (`src/farmbench/tools/registry/quotes.ts:277-366`) is crop-scoped (`channel.crop_ids`), and `get_cull_quote` / `get_calf_quote` cover live animals only. An agent can see the herd multiplier but not `catalog base price x welfare multiplier` for eggs, milk, or a carcass before committing.

**Fix:** add a read-only `quote_livestock_product` (or extend `get_cull_quote` with a `product` mode) that calls the same `livestockProductBaseQuoteCents` + `settledLotPriceCents` + `welfarePremiumMultiplier` seam used by `sellLivestockProduct` and reports the settlement stages.

## Verdict for the stage

**Partial.** Orientation is strong on the score and the certification card, weak on the decision thresholds and on product sale terms. An agent can see *that* welfare matters, not *where* the steps are.
