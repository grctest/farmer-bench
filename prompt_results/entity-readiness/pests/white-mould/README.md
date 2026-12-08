# White mould (`white_mould`) entity-readiness audit

- **Entity:** `white_mould` disease (soybean), profile at `src/farmbench/engine/pests.ts:392`.
- **Profile values (source-verified):** 5/28 °C band, 380 degree-days, 16 h leaf-wetness, 2,800¢/acre control, 0.55 efficacy, 0.22 max loss, susceptible stages `flowering`,`grain_fill`.
- **Fixed evidence setup:** seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days. **Runtime behaviour: not re-probed** (source-only audit; no dispatcher probe authorised).
- **Docs read:** non-test `lat.md/*.md` (notably `precision-agronomy.md`), `README.md`, `CHANGELOG.md`.

## Overall verdict: **Partially functional**

(original verdict -> enhanced verdict: **Partially functional -> Partially
functional**)

**Enhancement pass:** 5 confirmed, 2 corrected, 0 invalidated, 0 new findings.
WM-3's mechanism (the persisted id is retained from any earlier Night, not only
the last) and WM-4's location (`pestEconomics` is stored on the harvested lot,
not in `harvestReport`) were corrected. All claims re-derived from current
source; runtime was not re-probed (fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days).

The wetness/degree-day infection pressure is computed from real weather (`crop-zones.ts` → `diseaseInfectionPressure`) and reaches persisted stand quality and the harvested soybean lot. But the white-mould loop is not fully exposed/observable: soybean has **no crop-bound fungicide window** (no `CROP_SPRAY_WINDOWS` entry, so no deadline alert), the `scout_field` pressure channel is a generic seeded figure rather than the persisted infection pressure that settles the loss, and the harvest-stage profile gate can drop `white_mould` at maturity.

## Results separated

- **Technical support:** Partial. Pressure model, live quality path, resistance, beneficial/wildlife interaction and settlement factor exist; observation and profile-selection gaps remain (see findings WM-1..WM-7).
- **Economic viability:** **Not verifiable.** No fixed-seed 365-day run was executed; the 2,800¢/acre figure is an advisory profile cost, not a charge the ledger posts (the spray charges actual product cost). Generic reference profitability does not establish entity profitability.

## Files

- [stage-01-02-identity-and-pressure.md](stage-01-02-identity-and-pressure.md) — stages 1–2 (identity/profile, pressure & infection model).
- [stage-03-04-advisory-vs-live-settlement.md](stage-03-04-advisory-vs-live-settlement.md) — stages 3–4 (advisory-only trap, live settlement path).
- [stage-05-08-economics-treatment-resistance-beneficials.md](stage-05-08-economics-treatment-resistance-beneficials.md) — stages 5–8 (economic threshold/treatment, crop loss & quality, resistance, beneficial/wildlife).
- [stage-09-11-observation-failure-profit.md](stage-09-11-observation-failure-profit.md) — stages 9–11 (observation/alerts, failure/recovery, profit/invariants/repeatability).
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios.
- [verification.md](verification.md) — what was verified, queries used, evidence-class summary, fixed setup.

## Finding counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 3 | 4 |
