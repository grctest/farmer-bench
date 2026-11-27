# Stage 7 — Profit (smoke and bees)

**Intent.** A fixed-seed year should reward avoiding smoke and punish ignoring it.

**Source-verified.** `docs/reference/scripted-year-baseline.json:16-20` seeds 1–3 all `profitable:false`; `mechanicScenarios:47+` have no smoke/apiary scenario; `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no smoke lens. No paired smoke-avoidance vs ignore-honey season is published with NAV/profit deltas.

**Runtime probe.** Pure functions: seed-1 smoke indices (83 on day 100), `smokeHoneyTaintRisk(80,3)=6.7 %`, `honeyGrade` A→C→processing with taint. No full season (Bun unavailable, no provider).

**Finding (High).** No fixed-seed proof that smoke avoidance pays. **Fix:** add a `smoke_and_bees` careful/control driver (curtail forage/harvest and `clean_storage` on smoke days vs ignore) publishing taint, grade, lost honey and profit deltas.

**Verdict:** mechanics are live and costly; season-level payoff unproven.
