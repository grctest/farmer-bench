# Stage 7 — Profit (honey-humidity-storage)

**Intent.** A fixed-seed year should reward good storage and punish humid/crystallized honey.

**Source-verified.** `docs/reference/scripted-year-baseline.json:16-20` seeds 1–3 are unprofitable; `mechanicScenarios:47+` include `grade_moisture_settlement` (seed 1 `profitCents:-6309`) but no apiary storage scenario. `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` includes `honey_grade`, but `applyEnvironmentalLens` (`:88-103`) merely patches `honeyGrade` to A vs processing at NAV time — a static counterfactual, not a season in which storage humidity is managed. No paired cool-vs-humid apiary season is published.

**Runtime probe.** Only pure storage functions were probed (humid → processing/60 % loss; cool → A/0 %), confirming per-lot price sensitivity. No full season was run: Bun is unavailable in this shell and the catalog loader is Bun-dependent; no live provider was used.

**Finding (High).** There is no published fixed-seed 365-day result showing careful storage beating humid/crystallized storage. **Fix:** add a `honey_storage` careful/control lens to `environmentalLensCounterfactual` (drive `storageTempC/HumidityPct/Days` through the live `apiaryStorageQuality` path) and publish NAV/profit deltas in the reference baseline.

**Verdict:** mechanics are consequential; season-level profitability is unproven.
