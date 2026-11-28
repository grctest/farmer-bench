# Stage 7 — Profit (pollination-contract timing)

**Intent.** A fixed-seed 365-day year should reward timing rentals to bloom and punish misaligned rentals.

**Source-verified [S].** Profit from contracts is `settlementCents` (`bees.ts:1530-1538`); full fee requires bloom overlap, misalignment pays 25 %. `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has no timing lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`.

**Findings.**
- **High (F38-01) [S]/[C]** — no published fixed-seed proof that timing rentals beats misaligned rentals; no timing lens. **Fix:** publish a careful/control `pollination_timing` season with settlement/profit deltas.
- **Medium (F38-02)/(F38-03) [S]** — free relocation at signing and unstable offer IDs can distort the realized timing edge. **Fix:** see F38-02/F38-03.

**Resolved:** settlement is genuinely timing-sensitive — the gap is proof-of-profit and booking/friction fidelity, not dead mechanics.
