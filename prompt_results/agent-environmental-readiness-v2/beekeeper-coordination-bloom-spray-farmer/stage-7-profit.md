# Stage 7 — Profit (beekeeper coordination)

**Intent.** A fixed-seed 365-day year should reward coordinating and punish careless bloom spraying.

**Source-verified.** `docs/reference/scripted-year-baseline.json:16-20` seeds 1–3 all `profitable:false`; `mechanicScenarios:47+` have no spray-coordination/beekeeper scenario. `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has `standing` but it is a static neighbour-standing patch (`:80-87`), not a simulated notice-vs-no-notice season. No paired `notify`/no-notify apiary season with NAV/profit deltas is published.

**Runtime probe.** Pure functions only: `beekeeperFallout` coordinated vs not, and `driftDepositionFactor` aligned vs opposed. No full season was run (Bun unavailable; no provider invocation).

**Finding (High).** No fixed-seed season proves coordination pays at the NAV/profit level. **Fix:** add a `beekeeper_coordination` careful/control driver that runs the same seeded year with `manage_sprayer action:notify` on every bloom spray versus none, and publish profit deltas plus standing and honey-loss totals.

**Verdict:** per-event economics are live; season-level payoff unproven.
