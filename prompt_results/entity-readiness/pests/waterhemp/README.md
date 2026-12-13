# Waterhemp (`waterhemp`) entity-readiness audit

- **Entity:** `waterhemp` weed profile at `src/farmbench/engine/pests.ts:473`, hosts corn, corn_early, soybean.
- **Profile values (source-verified):** 10/35 °C band, 250 degree-days, no leaf-wetness threshold, 1,800¢/acre control, 0.85 efficacy, 0.3 max loss, stages emergence/vegetative/flowering.
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

Waterhemp is a normal (non-provisional) weed profile. The weed seedbank, mechanical/chemical resistance, beneficial and wildlife suppression, the weed-tool ladder and the scouting surface are live production paths. But the species-specific loss share is only a quality floor, the harvest settlement either skips or misapplies the weed band, a weed pass can be billed at another profile's price, and the species seed-return machinery is dead.

## Results separated

- **Technical support:** Partial (W-01..W-07).
- **Economic viability:** **Not verifiable.** No fixed-seed run; the 1,800¢/acre figure is charged only when waterhemp is the settled profile, and the ladder charges differ.

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 5 | 2 |

## Files

- [stage-01-02-identity-and-pressure.md](stage-01-02-identity-and-pressure.md) - stages 1-2.
- [stage-03-04-advisory-vs-live-settlement.md](stage-03-04-advisory-vs-live-settlement.md) - stages 3-4.
- [stage-05-08-economics-treatment-resistance-beneficials.md](stage-05-08-economics-treatment-resistance-beneficials.md) - stages 5-8.
- [stage-09-11-observation-failure-profit.md](stage-09-11-observation-failure-profit.md) - stages 9-11.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
