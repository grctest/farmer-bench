# Honey-bee colony (`bees`) — FarmBench individual-entity audit

Source re-derivation for `prompts/plan-prompt/animals-09-honey-bees.md` on 2026-12-28.
Scope: the honey-bee colony and the apiary that holds it; pollinated crops are audited only as the measurable downstream effect of colony health and `pollinationFactor`.

## Overall verdict (post-remediation, 2026-12-30)

**Fully functional (technical support).**

- **Technical support:** every finding originally flagged (F-01..F-08) is implemented and verified by targeted runtime tests; the previously blocking gaps — bee chores not binding worker capacity (F-01/HB-01) and generic apiary rejection codes (F-05/HB-03) — are closed, and the catalog/winter-ration, varroa-growth, `buy_livestock` redirect, `splitGate` early-season, valuation-basis and doc-pointer findings are fixed. No finding is left open or blocked.
- **Economic result:** **not re-probed.** Source-derived per-colony arithmetic suggests operating cost is coverable by honey alone and strongly positive with pollination fees, but a 25,000¢ hive capital needs ~1.5–2 seasons to repay. No fixed-seed 365-day run was executed, so profitability is not established.

## Original audit verdict (2026-12-28, preserved)

**Partially functional.**

- **Technical support:** the end-to-end loop is present and consequential — catalog + apiary acquisition, siting/water/drift, ration and starvation, weather/bloom foraging, varroa/queen lifecycle, seasonal split/winter-loss clock, graded honey, pollination contracts reaching crop yield, death/disposal and NAV/invariants. The blocking gap is **F-01**: bee chores are direct-charge and never bind a qualified worker/reserve capacity (HB-01 still open). Secondary gaps: **F-02** (`buy_livestock` schema hides the `bees` redirect), **F-03/F-04** (published catalog numbers understate the effective winter ration and mite growth), **F-05** (generic `VALIDATION_ERROR` codes, HB-03 still open).
- **Economic result:** **not re-probed.** Source-derived per-colony arithmetic suggests operating cost is coverable by honey alone and strongly positive with pollination fees, but a 25,000¢ hive capital needs ~1.5–2 seasons to repay. No fixed-seed 365-day run was executed, so profitability is not established.

## Evidence classes

- `source-verified` for every claim in this report.
- No `runtime-probed` claims; no operator authorisation for a fixed-seed dispatcher probe was recorded.
- `committed-artifact` / `historical` were not used as proof of current status.

Method: source-first (current `src/` and `lat.md/`), no `agent-readiness*`/`code-quality*`/sales/environmental prior reports used to establish status; semantic search was not required (`rg` + direct read). Ruleset/horizon recorded for any potential evidence: `realism_v1`, `individual` detail, standard opening farm, 365-day year. No runtime probe was run during the original audit.

Post-remediation evidence (2026-12-30): targeted Bun runtime tests were added and run for every finding; see [verification.md](verification.md) for the exact commands and results. Stage verdicts in the original stage files remain the 2026-12-28 audit record; the remediation closes F-01..F-08.

## Report contents

- [verification.md](verification.md) — anchor and reference checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-siting-housing.md](stage-02-siting-housing.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-foraging.md](stage-04-weather-foraging.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-lifecycle-timing.md](stage-06-lifecycle-timing.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-grading.md](stage-08-products-grading.md)
- [stage-09-pollination-contracts.md](stage-09-pollination-contracts.md)
- [stage-10-harvest-sell-cull.md](stage-10-harvest-sell-cull.md)
- [stage-11-byproducts-hive-value.md](stage-11-byproducts-hive-value.md)
- [stage-12-death-failure.md](stage-12-death-failure.md)
- [stage-13-profit-invariants.md](stage-13-profit-invariants.md)

## Stage verdicts at a glance

| Stage | Verdict |
|---|---|
| 1 Identity, catalog, acquisition | Partially functional (F-02) |
| 2 Siting and housing | Partially functional (F-01) |
| 3 Ration and nutrition | Partially functional (F-03, F-01) |
| 4 Weather and foraging | Fully functional |
| 5 Health and biosecurity | Partially functional (F-04, F-05) |
| 6 Lifecycle and timing | Partially functional (F-07, F-06) |
| 7 Daily chores | Partially functional (F-01 High, F-05) |
| 8 Products and grading | Fully functional |
| 9 Pollination contracts | Fully functional |
| 10 Harvest, sell, cull | Fully functional |
| 11 Byproducts and hive value | Fully functional (F-08) |
| 12 Death and failure | Partially functional |
| 13 Profit, invariants | Partially functional; economics not re-probed |
