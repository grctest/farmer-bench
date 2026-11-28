# Stage 4 — Honey taint (smoke and bees)

**Intent.** Smoke should affect honey grade/lots (`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary`).

**Source-verified [S].** `bees-winter-storage.ts:90-105` accumulates `smokeTaintPct = min(100, prior + smokeHoneyTaintRisk(smokeIndex,1))` on smoke-restricted days and debits `colony.healthPct`. `honeyGrade:123-174` downgrades taint: `≥25 % → processing` (`:155`), A with >8 % → C (`:156`), A with >0 % → B (`:157`). Taint alerts at `bees.ts:776-783`; clean-storage mitigation via `entry.smokeTaintMitigationPct` (`bees-winter-storage.ts:90-93`).

**Findings.**
- **Medium (F40-02) [S]** — taint is absent from `get_apiary_quality`. **Fix:** add `smokeTaintPct`.
- **Medium (F40-03) [S]** — the food-safety observation reads `view.smokeTaintPct` via an unsafe cast; the persisted field is `smokeTaintPct` on `ApiaryState` (`bees.ts:214`) but the moisture/purity reads are stale. **Fix:** read persisted fields directly.

**Resolved:** smoke taint genuinely changes honey grade and price — confirmed live.
