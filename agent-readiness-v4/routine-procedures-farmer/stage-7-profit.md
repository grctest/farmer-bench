# Stage 7 — Profit (v4, seed 1)

**Still-open (F7, V3 external).** The v3 with-vs-without-procedures probe ended NAV exactly `-$29,800` apart — the procedure fees — with no offsetting reward. That probe was **not re-run** in v4, and the structural reason is unchanged: no welfare procedure channel, no sale-access signal, no condition credit. Complications now add real costs (F3 FIXED), which may widen the negative gap rather than close it. `docs/reference/scripted-year-baseline.json` seed 1 remains unprofitable (`profitCents:-478835`); fixed-cost/yield calibration is external-data per `lat.md/agent-readiness.md#Final remediation pass`.

**Fix.** Add a `husbandryProcedureScore` folded into `herdWelfare` and the sale multiplier, a Night discipline credit, and a with-vs-without NAV regression; then publish a reviewed profitability floor. Do not invent constants. Source+doc verified, runtime not re-probed.
