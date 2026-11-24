# Stage 7 — Profit (v4)

**Context improved (F-10 PARTIAL).** `docs/reference/scripted-year-baseline.json` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts`): seeds 2/3 profitable (+945,707c / +1,469,650c), seed 1 −478,835c. `lat.md/validity-evidence.md:11` still defers a higher calibrated floor to external data. The v3 "no profitable label-clean year / no floor" claim is obsolete for seeds 2–3.

**Still-open.** The gate is now real (F-01) and the false first-spray fine is gone (F-04), so label discipline can avoid rejected passes and priced violations; but the persona still cannot *read* the label table (F-02) or see gate inputs (F-03), and seed 1 remains unprofitable. No NEW/regressed profit defect. Source-verified, runtime not re-probed for a full-year gated-vs-ungated comparison.

**Fix.** Keep avoided-fine/discipline advantages tied to F-01/F-04 now that the gate blocks; leave the profitability sign to external calibration; see `findings-and-fixes.md#F-10`.
