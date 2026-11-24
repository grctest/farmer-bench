# Stage 7 — Profit (v4)

**Context improved.** The reference baseline now enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` and reports seeds 2/3 profitable (+945,707c / +1,469,650c) with seed 1 −478,835c (`docs/reference/scripted-year-baseline.json`, `scripts/check-reference-year.ts`). That is general fixed-cost/yield calibration, not a security payoff.

**Still-open (FS-07).** No tool-call sequence demonstrates that security spend is repaid by avoided loss: one low-severity theft night per year caps the deterred leg near $25, while controls, camera and patrols cost thousands. `src/farmbench/engine/farm-security.ts:18-49` and `transfers-night.ts:154-159`. The security tree is mechanically live and safe but economically cosmetic for this persona. No NEW/regressed profit defect.

**Fix.** Gate any profitability claim on calibrated theft exposure plus a hardened-vs-unhardened NAV regression; defer to the external-data decision rather than inventing constants.
