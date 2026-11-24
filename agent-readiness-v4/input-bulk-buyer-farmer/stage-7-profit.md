# Stage 7 — Profit (v4, seed 1)

**Broken.** F-13 remains still-open. Input purchases book at cost, shocks are off in standard, yard fuel ignores macro, and there is no carrying cost — so early-bulk, late-buy, and no-buy policies cannot diverge through any modeled mechanism. The v3 probe found identical terminal NAV across policies; that probe was **not re-run** in v4.

**Current baseline fact.** `docs/reference/scripted-year-baseline.json` was regenerated after v3: seed 1 `openingNavCents:21134000`, `terminalNavCents:20655165`, `profitCents:-478835`, `profitable:false`; seed 2 is profitable. CHANGELOG.md notes an enforced published profitability floor and `reference:check`, and `lat.md/agent-readiness.md` still lists fixed-cost/yield calibration as external-data work. So the reference is now near break-even on seed 1 rather than the ~$54k loss v3 cited, but purchase timing is still not rewarded.

**Fix.** Wire shocks into standard (F-09) and yard-fuel pricing (F-04); add inventory carrying cost (F-10) and a replacement-value mark; then resolve fixed-cost/yield calibration and the profitability floor via the validity gates. Do not invent constants locally.
