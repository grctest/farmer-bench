# Potato late blight (`potato_late_blight`) entity-readiness audit

- **Entity:** `potato_late_blight` disease (potato), profile at `src/farmbench/engine/pests.ts:422`.
- **Profile values (source-verified):** 7.2/29 °C band, 320 degree-days, 10 h leaf-wetness, 4,200¢/acre control, 0.7 efficacy, 0.5 max loss, susceptible stages `vegetative`,`flowering`,`grain_fill`.
- **Fixed evidence setup:** seed `42`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts:241`), opening scenario "standard diversified farm", 365-day horizon. **Runtime behaviour: not re-probed** (source-only; no dispatcher probe authorised).
- **Docs read:** non-test Markdown directly under `lat.md/`, plus `README.md` and `CHANGELOG.md`.

## Overall verdict: **Partially functional**

Late blight is the deterministic first-match potato disease and the potato harvest settles blight grade/value, protectant timing and curing. But the settlement is driven by a **separate weather model** (`potatoBlightPressure`) that never consults the profile's degree-day/wetness thresholds, so the audited profile parameters are not the settlement inputs, and the live threshold alert prices a constant crop value.

## Results separated

- **Technical support:** Partial. Blight pressure -> cure -> grade -> lot works; profile-parameter linkage, dew-driven pressure and treatment-cost parity do not (PB-1, PB-4, NEW-A, NEW-B).
- **Economic viability:** **Not verifiable.** No fixed-seed run; the 4,200¢/acre figure is advisory. Source arithmetic: potato crop value 550 cwt x 1,200¢ = 660,000¢/acre, so the economic threshold `4200/(660000*0.5*0.7) = 0.018`.

## Finding counts (fresh audit)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 4 | 7 |

## Files

- [stage-01-02-identity-and-pressure.md](stage-01-02-identity-and-pressure.md) - stages 1-2.
- [stage-03-04-advisory-vs-live-settlement.md](stage-03-04-advisory-vs-live-settlement.md) - stages 3-4.
- [stage-05-08-economics-treatment-resistance-beneficials.md](stage-05-08-economics-treatment-resistance-beneficials.md) - stages 5-8.
- [stage-09-11-observation-failure-profit.md](stage-09-11-observation-failure-profit.md) - stages 9-11.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
