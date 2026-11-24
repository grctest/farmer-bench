# Stage 7 — Profit (v4)

**Context improved (F12 PARTIAL).** `docs/reference/scripted-year-baseline.json` now enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts`): seeds 2/3 are profitable (+945,707c / +1,469,650c) and seed 1 is −478,835c. Tenant NAV accounting in `src/farmbench/engine/scoring.ts` is correct. The v3 "0/3 profitable, no floor" state is obsolete. `lat.md/validity-evidence.md:11` still defers a higher calibrated floor to external cost/yield data (F15 doc contradiction fixed).

**Still-open.** Seed 1 — the prompt's fixed seed — remains unprofitable, and `tenant_farmer` (`src/farmbench/runner/lifecycle-drivers.ts:874-880`) still only calls `get_financial_report` rather than running a lease/settle/notice loop. F11's un-keyed acreage reports also weaken program income on leased ground.

**Fix.** Calibrate seed-1 economics externally, then evolve the tenant driver; see `findings-and-fixes.md#F12/#F11`.
