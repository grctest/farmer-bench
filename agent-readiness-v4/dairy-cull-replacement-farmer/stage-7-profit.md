# Stage 7 — Profit (v4)

**Intended behavior (lat.md).** A fixed-seed season should reward disciplined turnover and punish overholding/overpaying through productivity and cash (`lat.md/scoring.md`, `lat.md/agent-readiness.md`).

**Works now.** Cull pricing is engine-derived and caller marks are rejected; processing receivables settle to cash on their due day (`src/farmbench/engine/market-system.ts:601-621`). Profitability flags are now checked against a published floor of 1 cent (`scripts/check-reference-year.ts:13`), and the reference baseline is much healthier than v3's: seed 1 `profitCents: -478835` (still unprofitable), seeds 2/3 `+945707` / `+1469650` (`docs/reference/scripted-year-baseline.json`).

**Broken / missing.** The v3 365-day turnover-vs-hold probe was **not re-executed** in v4. With culling bypassable at the fresh-herd gate (DCR-03) and no `cull_cycle_profit` readout, disciplined turnover is still not shown to beat holding. Seed 1 remains below the floor. Fixed-cost/yield calibration needs external data.

**Exact fixes.** Resolve DCR-03/04 first, then recalibrate fixed costs/yield from external data, add a cheaper milking path and publish `cull_cycle_profit` netting purchases, cull receipts, feed and attrition. Do not patch with arbitrary constants.
