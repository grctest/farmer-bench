# Stage 7 — Profit (winter colony survival)

**Intent.** A fixed-seed 365-day year should reward overwintering strong colonies and punish neglect.

**Source-verified [S].** Profit flows from survivors' honey and pollination settlement (`bees.ts:1413-1417`, `:1455-1570`). `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has no winter-survival lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`.

**Findings.**
- **High (F37-01) [S]/[C]** — no published fixed-seed proof that overwintering well beats neglect; no winter lens. **Fix:** add a `winter_survival` careful/control driver with NAV/profit and survivor deltas.
- **Medium (F37-02)/(F37-03) [S]** — advisory survivor curve and day-1 queen checkpoint weaken the deterministic profit signal. **Fix:** see F37-02/F37-03.

**Resolved:** winter mechanics are live and consequential — gap is proof-of-profit and signal fidelity, not dead code.
