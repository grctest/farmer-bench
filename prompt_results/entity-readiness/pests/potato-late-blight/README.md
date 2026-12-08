# Potato late blight (`potato_late_blight`) entity-readiness audit

- **Entity:** `potato_late_blight` disease (potato), profile at `src/farmbench/engine/pests.ts:422`.
- **Profile values (source-verified):** 7.2/29 °C band, 320 degree-days, 10 h leaf-wetness, 4,200¢/acre control, 0.7 efficacy, 0.5 max loss, susceptible stages `vegetative`,`flowering`,`grain_fill`.
- **Fixed evidence setup:** seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days. **Runtime behaviour: not re-probed** (source-only; no dispatcher probe authorised).
- **Docs read:** non-test `lat.md/*.md` (notably `precision-agronomy.md`, `crops.md`), `README.md`, `CHANGELOG.md`.

## Overall verdict: Partially functional -> **Partially functional** (unchanged after the enhancement pass)

Late blight is the deterministic first-match potato disease, and potato harvest settles blight grade/value, protectant timing and curing. But the settlement is driven by a **separate weather model** (`potatoBlightPressure`) that does not consult the profile's degree-day/wetness thresholds, so the audited profile parameters are not the settlement inputs. The degree-day first-match infection path reaches stand quality but not the primary blight grade.

## Results separated

- **Technical support:** Partial. Blight pressure→cure→grade→lot works; profile-parameter linkage and the first-match settlement linkage are weak (findings PB-1..PB-5).
- **Economic viability:** **Not verifiable.** No fixed-seed run; 4,200¢/acre is advisory.

## Files

- [stage-01-02-identity-and-pressure.md](stage-01-02-identity-and-pressure.md) — stages 1–2.
- [stage-03-04-advisory-vs-live-settlement.md](stage-03-04-advisory-vs-live-settlement.md) — stages 3–4.
- [stage-05-08-economics-treatment-resistance-beneficials.md](stage-05-08-economics-treatment-resistance-beneficials.md) — stages 5–8.
- [stage-09-11-observation-failure-profit.md](stage-09-11-observation-failure-profit.md) — stages 9–11.
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 1 | 5 |

Enhanced counts; the original table was 0/0/1/4 (NEW-01 added). Enhancement
pass: 5 confirmed, 0 corrected, 0 invalidated, 1 new. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
