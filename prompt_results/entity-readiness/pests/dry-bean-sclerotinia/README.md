# Dry bean sclerotinia (`dry_bean_sclerotinia`) entity-readiness audit

- **Entity:** `dry_bean_sclerotinia` disease at `src/farmbench/engine/pests.ts:489`, hosts dry bean and sunflower.
- **Profile values (source-verified):** 10/28 °C band, 380 degree-days, 12 h leaf wetness, 3,200¢/acre control, 0.6 efficacy, 0.25 max loss, stages flowering/grain_fill.
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

The whole-field harvest path settles sclerotinia end to end: persisted infection pressure -> `sclerotiniaDiseasePressure` -> severity factor at the published 0.25 max loss -> timing grade -> lot grade/value, with a head-rot alert and a dry-bean spray window. But the default zoned harvest path bypasses that branch entirely for dry bean and sunflower, the persisted pressure never decays, the 3,200¢/acre cost is never charged, and sunflower gets no window alert.

## Results separated

- **Technical support:** Partial (DS-1..DS-5).
- **Economic viability:** **Not verifiable.** No fixed-seed run. Source arithmetic: dry bean 2,000 lb/ac x 35¢ = 70,000¢/acre gives an economic threshold `3200/(70000*0.25*0.6) = 0.305`; sunflower 2,200 lb x 25¢ = 55,000 gives `0.388`.

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 1 | 2 | 3 |

## Files

- [stage-01-02-identity-and-pressure.md](stage-01-02-identity-and-pressure.md) - stages 1-2.
- [stage-03-04-advisory-vs-live-settlement.md](stage-03-04-advisory-vs-live-settlement.md) - stages 3-4.
- [stage-05-08-economics-treatment-resistance-beneficials.md](stage-05-08-economics-treatment-resistance-beneficials.md) - stages 5-8.
- [stage-09-11-observation-failure-profit.md](stage-09-11-observation-failure-profit.md) - stages 9-11.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
