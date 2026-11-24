# Stage 7 — Profit (v4, seed 1)

**Still-open (CN-11, external data).** No scorer field reads colostrum/mineral state directly; neonatal care now changes surviving head (CN-01 FIXED) but there is still no weaned-head price or per-head NAV term (CN-02 residual). `docs/reference/scripted-year-baseline.json` was rebalanced after v3 (seed 1 `profitCents:-478835`, `profitable:false`; seed 2 profitable) and CHANGELOG.md notes an enforced published floor, but fixed-cost/yield calibration remains external-data work per `lat.md/agent-readiness.md#Final remediation pass`.

**Fix order after v4.** CN-01/CN-02's survival half are done; next land the weaned-head transition and price, then the decision support (CN-04/05/06/09/10), then cost/CN-08-style correctness (CN-07). Do not invent a profitability constant locally; re-baseline after external calibration. Source+doc verified, runtime not re-probed for a full-season fed-vs-missed comparison.
