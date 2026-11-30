# Paid-information-portfolio farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** purchase/fidelity/trial wiring resolved; information has no settled payoff (F110-01). **Still open:** F110-01 High. **Resolved since prior audit:** single infoEconomyToolEntries, centralized fidelity, settleStripTrialsNight.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Sensor/subscription purchases, bounded fidelity, forecast scoring and strip-trial inference are live and state-bound. The defining economic loop is broken at the decision seam: the value-of-information readouts are observation-only and no tool consumes purchased fidelity into a priced marketing/agronomy decision (F110-01). **Technical support:** partial (1 open High). **Economic viability:** **Not verifiable** — no authorized fixed-seed 365-day information-portfolio run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e`.
- Seed `7`; ruleset `standard`; opening `default crop farm with cash for information purchases`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = dated `lat.md`/CHANGELOG. **runtime-probed** = none. **historical** = earlier audit folders, leads only.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Portfolio purchase | Cash, catalog price, unique state-bound assets | source-verified | none |
| 2. Fidelity | Noise multipliers only over active/covered assets | source-verified | none |
| 3. Forecast skill | Forecasts scored vs replayed weather/price | source-verified | none |
| 4. Trial inference | Strip trials produce state-bound 80% CI | source-verified | none |
| 5. Settlement | Costs post once, but VOI readouts never change a decision | source-verified | F110-01 |

## Now-fixed / resolved since prior audit

- `infoEconomyToolEntries` is the single registered view (`info-economy.ts:256`), with `subscribe` (`info-economy.ts:408`) and `buy_sensor` (`:260`) state-bound and catalog-priced (source-verified).
- Fidelity multipliers are centralized in `info-sensors.ts#sensorNoiseMultiplier`, `info-subscriptions.ts#subscriptionNoiseMultiplier`, `info-network.ts#adviceQualityMultiplier` (source-verified).

Full traces: `stage-1-portfolio-purchase.md` … `stage-5-settlement.md`, `findings-and-fixes.md`, `verification.md`.