# Stage 7 — Profit (365-day irrigated year)

Horizon 365 days; seed/ruleset/scenario: **not re-probed**. Evidence: **source-verified arithmetic/constants** + **committed-artifact** reference. No runtime claim.

## Cost stack (source constants, all once-posted)

- Water right: `annual_limit_ml×2500 + max_flow_lpm×100` ¢/year of term + `field.acres×1000` ¢ (handler formula, Stage 2).
- Pumping energy: pumped ML ÷ pump efficiency (well 0.65 at purchase) × 1.8 kWh/ML × right tariff (catalog `energy_cost_cents_per_kwh`, legacy fallback 10–12¢) — charged on **pumped** mm at completion.
- Pivot service 6,000¢ (+8 uniformity points); frost arm 18,000¢/night-field; winterise 6,000¢ (vs burst 65,000¢ + 21-day outage); well test fee; sensor recalibration fee.
- Avoided loss: ET-deficit yield factor (`1 − Ky×(1−ETa/ETm)`) recovers yield when soil water is maintained through peak stages (weights to 1.5 in effective-water terms — see Stage 6 caveat).

## Second-cycle / repeatability (source level)

A second irrigation order on a later day settles independently (per-order completion, pumped-today capacity resets daily, annual usedMl accumulates until repurchase — F27-02). Winterise/burst stamps are per crop-year. No hidden once-only gate blocks cycle 2.

## Not proven

- No persona-specific 365-day irrigated run (seed/ruleset/scenario) is recorded in source/docs. The generic scripted reference is unprofitable seeds 1–3 (**committed-artifact**) and is not an irrigation persona. `CHANGELOG.md` notes provisional calibration throughout.
- Because effective water can be inflated by caller stage/uniformity (F27-03) and VRI cannot reduce pumped charges (F27-01), any source-only profit estimate for a "careful VRI" strategy is not meaningful: the careful path pays identical rights/energy to the careless path while receiving less (or caller-inflated) effective water.

## Verdict

- Technical support: **Partially functional** (Stages 1–6).
- Economic viability: **Not verifiable.** The cost stack is real and bounded, and avoided ET-deficit loss is modelled, but whether a recorded irrigated year pays for rights + pumping + service + frost + winterisation cannot be established source-only — and the two accounting defects (F27-01/F27-03) must be fixed before any careful-vs-neglect profit claim is trustworthy.
