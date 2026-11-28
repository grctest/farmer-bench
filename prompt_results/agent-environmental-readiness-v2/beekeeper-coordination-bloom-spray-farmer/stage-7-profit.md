# Stage 7 — Profit (beekeeper coordination / bloom spray)

**Intent.** A fixed-seed 365-day year should reward coordinating and punish careless bloom spraying.

**Source-verified [S].** Coordination changes pollination settlement fee through `(1 - beekeeperFallout.feeDockShare)` (`bees.ts:1529`) and standing via `buyerStanding`; honey gain is affected by drift health loss (`bees.ts:1041-1051`). `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has a static `standing` patch but no coordination lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`.

**Findings.**
- **High (F36-01) [S]/[C]** — no published fixed-seed proof that coordination beats careless spraying; no `beekeeper_coordination` counterfactual. **Fix:** add a careful/control coordination lens with NAV/profit deltas.
- **Medium (F36-02)/(F36-03) [S]/[R]** — adjacency labeling and boolean colony dose blunt the profit signal for `near_bloom` hives and large apiaries. **Fix:** geometry exposure + graded hazard factor.

**Resolved:** coordination is mechanically consequential (not cosmetic) — the gap is proof-of-profit and signal fidelity.
