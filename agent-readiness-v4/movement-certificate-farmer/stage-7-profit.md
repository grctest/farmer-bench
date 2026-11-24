# Stage 7 — Profit (v4)

**Intended behavior (lat.md).** A fixed-seed season should reward documented movement and punish gaps through blocked sales, with a published profitability floor (`lat.md/scoring.md`, `lat.md/agent-readiness.md`).

**Works now.** The reference baseline improved materially from v3: seed 1 `profitCents: -478835, profitable: false`, seeds 2/3 `+945707` / `+1469650` (`docs/reference/scripted-year-baseline.json`). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` is enforced (`scripts/check-reference-year.ts:13`).

**Broken / missing.** There is still no clean-movement premium in `sellLivestockProduct` and no movement NAV bucket; because certificates are not sale gates, gaps cannot block a sale either (MVC-1/2). Seed 1 remains below the floor. A 365-day documented-vs-undocumented comparison was **not re-executed** in v4; the v3 conclusion that the log is economically cosmetic is unchanged except for the smaller baseline loss.

**Exact fix (product/economics decision).** Add a priced documented-movement signal at sale/NAV, close MVC-1/2 so the signal is enforceable, and recalibrate fixed costs/yields from external data before publishing a movement-specific floor.
