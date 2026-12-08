# Fusarium head blight (`fusarium_head_blight`) entity-readiness audit

- **Entity:** `fusarium_head_blight` disease (winter wheat, barley), profile at `src/farmbench/engine/pests.ts:407`.
- **Profile values (source-verified):** 5/30 °C band, 400 degree-days, 15 h leaf-wetness, 2,400¢/acre control, 0.6 efficacy, 0.3 max loss, susceptible stage `flowering`.
- **Fixed evidence setup:** seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days. **Runtime behaviour: not re-probed** (source-only; no dispatcher probe authorised).
- **Docs read:** non-test `lat.md/*.md` (notably `precision-agronomy.md`, `crops.md`, `compliance-trade.md`), `README.md`, `CHANGELOG.md`.

## Overall verdict: Partially functional -> **Partially functional** (unchanged after the enhancement pass)

Enhancement pass: 4 confirmed, 0 corrected, 1 invalidated (FB-4, already fixed
in current source), 1 new (NEW-01). See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

Barley has a complete head-blight loop (grade, DON risk, malting rejection, window alert). Winter wheat gets a grade/value adjustment but **no `donRiskPct`**, so `mycotoxinRiskIndex` never reflects its head-blight risk, and winter wheat has **no crop-bound spray window**. The profile's 0.3 max loss is not consumed by the head-timing settlement curve.

## Results separated

- **Technical support:** Partial. Pressure from persisted wetness reaches the wheat/barley harvest branch; barley carries DON into the mycotoxin authority; winter wheat does not (findings FB-1..FB-5).
- **Economic viability:** **Not verifiable.** No fixed-seed run was executed; the 2,400¢/acre figure is advisory.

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
| 0 | 1 | 3 | 1 |

Enhanced counts; the original table was 0/1/2/2 (FB-4 invalidated, NEW-01 added).
