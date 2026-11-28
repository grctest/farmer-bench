# Stage 7 — Profit (drought-heat at bloom)

**Intent.** A fixed-seed 365-day year should reward hedging drought/heat and punish ignoring them; extreme regimes must not be cosmetic.

**Source-verified chain [S].** Profit is realized through honey gain (`bees.ts:1090-1098`), pollination settlement (`bees.ts:1455-1570`) and lot sales. `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) is the published careful/control NAV counterfactual registry; it currently has only five generic lenses and **no** drought/heat apiary lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1, 2, 3: `profitCents` −20,105,289 / −26,548,381 / −13,077,812, all `profitable:false`.

**Findings.**
- **High (F34-02) [S]/[C]** — no published fixed-seed counterfactual demonstrating that hedging drought/heat changes profit; the generic scripted year is unprofitable for seeds 1–3 and no apiary climate lens exists. **Fix:** add paired drought/heat careful/control seasons to `ENVIRONMENTAL_LENSES` with NAV/profit deltas.
- **High (F34-01) [S]/[R]** — on seed 1 the headline anthesis heat-kill edge is unreachable, so the heat side of the hedge cannot be exercised in the audit year. **Fix:** see F34-01.

**Resolved (verified):** the underlying drought/heat mechanics are live and consequential to honey and settlement; the gap is proof-of-profit and trigger reachability, not dead simulation code.
