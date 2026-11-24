# Stage 7 — Profit (v4)

**Context improved (PG-10 PARTIAL).** `docs/reference/scripted-year-baseline.json` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts`): seeds 2/3 profitable (+945,707c / +1,469,650c), seed 1 −478,835c. Fixed-cost/yield calibration for seed 1 still needs external data (`lat.md/validity-evidence.md:11`). The prompt's fixed seed therefore still ends in the red.

**Still-open.** PG-9: grazing-manure economics remain pure/unposted (`src/farmbench/engine/grazing.ts:675`), so a grazed herd's manure produces no ledger value. PG-5/PG-8: without a grazing view or stocking signal, disciplined leased grazing cannot be distinguished from overstocking by the agent before condition/mortality land. No NEW/regressed profit defect.

**Fix.** Resolve external calibration, post grazing-manure handling costs, and surface grazing/stocking signals before claiming a leased-grass profit lever; see `findings-and-fixes.md#PG-9/#PG-10`.
