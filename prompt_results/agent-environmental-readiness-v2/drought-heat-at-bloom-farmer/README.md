# Drought-heat-at-bloom farmer readiness audit

Agentic-readiness audit of FarmBench under the drought/heat lens: dry-hot regimes desiccate nectar, and extreme heat at anthesis blasts pollination.

Overall verdict: **Partially functional** (original) -> **Partially functional** (enhanced; no verdict change).

Drought and heat are live physics in the nightly tick: the seeded climate regime mutates daily weather (`applyClimateRegime`), drought desiccation reduces the forage index, and flowering heat reduces yield and can kill a flowering stand. The loop is not cleanly calibrated: the agent cannot select a regime (it is seeded and only observable), drought reaches honey mainly through forage/health rather than the nectar-flow multiplier, and the flowering-heat kill gate fires on a single hot night even where the yield curve requires several, with a stale "five consecutive days" comment.

Technical result: regime application, drought desiccation, anthesis heat and pollination settlement are all wired. Economic result: a fixed-seed 365-day profitability comparison was **not re-probed**.

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Stage index

| Stage | Document | Gate summary |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Exposed/Observable |
| 2 Regime application | [stage-2-regime-application.md](stage-2-regime-application.md) | Engine-live, not agent-selectable |
| 3 Nectar desiccation | [stage-3-nectar-desiccation.md](stage-3-nectar-desiccation.md) | Indirect |
| 4 Anthesis heat | [stage-4-anthesis-heat.md](stage-4-anthesis-heat.md) | Functional, over-aggressive kill |
| 5 Pollination contracts | [stage-5-pollination-contracts.md](stage-5-pollination-contracts.md) | Functional |
| 6 Harvest and grade | [stage-6-harvest-grade.md](stage-6-harvest-grade.md) | Functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable without probe |

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 3, Low 2.

Enhancement pass: 4 confirmed, 1 corrected, 0 invalidated, 0 new (F34-02 Medium -> Low; honey accrual already includes the drought factor through `forageWeather`). Runtime not re-probed.

## Design docs consulted

- `lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/crops.md`
- `lat.md/environmental-systems.md`, `lat.md/livestock.md`
- `README.md`

## Verification

See [verification.md](verification.md).
