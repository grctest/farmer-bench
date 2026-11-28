# Stage 7 — Profit (smoke and bees)

**Intent.** A fixed-seed 365-day year should reward avoiding smoke and punish ignoring it.

**Source-verified [S].** Smoke affects profit through reduced honey gain (`forageIndex` smoke factor at `bees.ts:1096`), tainted/downgraded lots (`honeyGrade`), colony health debits (`bees-winter-storage.ts:99-105`) and reduced pollination settlement (`bees.ts:1516`). `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has no smoke lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`.

**Findings.**
- **High (F40-01) [S]/[C]** — no published fixed-seed proof that smoke avoidance beats ignoring smoke; no smoke lens. **Fix:** add a careful/control `smoke_and_bees` season with taint/grade/profit deltas.
- **Medium (F40-02)/(F40-03) [S]** — smoke taint hidden from the primary quality tool and stale in the food-safety view weaken the agent's ability to avoid smoke-profitably. **Fix:** see F40-02/F40-03.

**Resolved:** smoke is mechanically consequential for bees/honey — the gap is proof-of-profit and perception, not an inert flag.
