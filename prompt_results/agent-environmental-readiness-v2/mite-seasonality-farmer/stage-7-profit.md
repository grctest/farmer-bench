# Stage 7 — Profit (mite seasonality)

**Intent.** A fixed-seed year should reward seasonal mite timing and punish neglect/mistiming.

**Source-verified.** `docs/reference/scripted-year-baseline.json:16-20` seeds 1–3 all `profitable:false`; `mechanicScenarios:47+` contain no apiary/mite scenario. `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no Varroa lens. No paired "treated at warm onset" vs "neglected / forced with supers" season with profit deltas is published.

**Runtime probe.** Pure functions only (`varroaSeasonFactor`, winter-loss curve); no full 365-day season (Bun unavailable, no provider).

**Finding (High).** No fixed-seed proof that seasonal treatment timing pays. **Fix:** add a `mite_seasonality` careful/control driver (treat at warm onset vs neglect vs forced-with-supers) publishing mite peaks, colony losses, condemned honey and profit deltas.

**Verdict:** per-colony and per-lot economics are live; season payoff unproven.
