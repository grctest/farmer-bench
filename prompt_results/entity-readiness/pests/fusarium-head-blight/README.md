# Fusarium head blight (`fusarium_head_blight`) entity-readiness audit

- **Entity:** `fusarium_head_blight` disease (hosts winter wheat, barley), profile at `src/farmbench/engine/pests.ts:407`.
- **Profile values (source-verified):** 5/30 °C band, 400 degree-days, 15 h leaf-wetness, 2,400¢/acre control, 0.6 efficacy, 0.3 max loss, susceptible stage `flowering`.
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only; no dispatcher probe authorised).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

Head blight is simulated end to end on barley (pressure -> persisted infection -> head-timing grade/value -> DON stamp -> outlet refusal -> spray-window alert), and on winter wheat through the zoned harvest path, but the two host crops do not share one consequence contract: the whole-field harvest path stamps DON only for barley, winter wheat has no crop-bound spray window, the profile's published max loss does not drive the timing curve, and no beneficial release can target this guild.

## Results separated

- **Technical support:** Partial. Pressure and infection are live (`crop-zones.ts#cropWeatherStress` -> `agronomy.ts` -> harvest settlement); grade/value, DON, malting rejection and resistance gates exist; winter-wheat and whole-field inconsistencies remain (FB-1..FB-3, FB-5, NEW-01..NEW-05).
- **Economic viability:** **Not verifiable.** No fixed-seed run was executed. Source arithmetic gives a winter-wheat economic threshold of 0.278 and barley 0.312 at catalog crop values, but no runtime profitability is claimed.

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 7 | 2 |

## Files

- [stage-01-02-identity-and-pressure.md](stage-01-02-identity-and-pressure.md) - stages 1-2.
- [stage-03-04-advisory-vs-live-settlement.md](stage-03-04-advisory-vs-live-settlement.md) - stages 3-4.
- [stage-05-08-economics-treatment-resistance-beneficials.md](stage-05-08-economics-treatment-resistance-beneficials.md) - stages 5-8.
- [stage-09-11-observation-failure-profit.md](stage-09-11-observation-failure-profit.md) - stages 9-11.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
