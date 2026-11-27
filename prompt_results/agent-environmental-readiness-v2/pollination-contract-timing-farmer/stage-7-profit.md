# Stage 7 — Profit (pollination-contract timing)

**Intent.** A fixed-seed year should reward timing contracts to bloom and punish misaligned rentals.

**Source-verified.** `docs/reference/scripted-year-baseline.json:16-20` seeds 1–3 `profitable:false`; `mechanicScenarios:47+` have no pollination-contract scenario. `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no rental-timing lens. No paired "timed to GDD flowering" vs "nectar-season window" season is published with NAV/profit deltas.

**Runtime probe.** `stageForGdd(500,1000)='flowering'`, confirming the stage helper used at settlement; no full season run (Bun unavailable, no provider).

**Finding (High).** No fixed-seed proof that timing skill pays. **Fix:** add a `pollination_timing` careful/control driver that accepts the GDD-timed offer versus the generic window, then publish settlement totals, booking-fee count and profit deltas in the reference baseline.

**Verdict:** per-contract economics are correct and cash-bearing; season-level payoff unproven.
