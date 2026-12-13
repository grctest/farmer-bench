# Potato PVY / blackleg (provisional) entity-readiness audit

- **Entity:** `potato_pvy` and `potato_blackleg` provisional disease profiles at `src/farmbench/engine/pests.ts:442` and `:457`, host crop potato.
- **Profile values (source-verified):** PVY 10/30 °C, 420 degree-days, no wetness threshold, 3,800¢/acre, 0.55 efficacy, 0.3 max loss, stages emergence/vegetative; blackleg 7.2/27 °C, 360 degree-days, 14 h wetness, 3,200¢/acre, 0.5 efficacy, 0.28 max loss, stages emergence/vegetative; both `provisional: true`.
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only; no dispatcher probe authorised).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

Both profiles exist as distinct, typed, bounded entries and are exposed through the advisory scouting and forecast-alert surface. Neither has a persisted pressure channel or any harvest/sale settlement: potato settlement is owned by `potato_late_blight`. The gap is documented in source (`pests.ts:437-441`) and in `lat.md/precision-agronomy.md`, but provisional provenance is not shown on the scout card.

## Results separated

- **Technical support:** Partial. Identity, bounded pressure math and advisory reads work; no live pressure path reaches potato state for either profile.
- **Economic support:** **Not functional** for these profiles. The 3,800/3,200¢ per-acre costs are advisory constants; no path charges them from state and no PVY/blackleg yield or grade loss is booked at any outlet.

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 3 |

## Files

- [stage-01-02-identity-and-pressure.md](stage-01-02-identity-and-pressure.md) - stages 1-2.
- [stage-03-04-advisory-vs-live-settlement.md](stage-03-04-advisory-vs-live-settlement.md) - stages 3-4.
- [stage-05-08-economics-treatment-resistance-beneficials.md](stage-05-08-economics-treatment-resistance-beneficials.md) - stages 5-8.
- [stage-09-11-observation-failure-profit.md](stage-09-11-observation-failure-profit.md) - stages 9-11.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
