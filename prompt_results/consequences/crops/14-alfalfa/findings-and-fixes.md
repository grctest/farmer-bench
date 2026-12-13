# Findings and fixes — alfalfa

Severity: Critical/High/Medium/Low per the shared consequence contract. Evidence: **SV**
source-verified, **CA** committed-artifact, **H** historical.

## Resolved since prior audit

Prior run: `prompt_results/consequences/crops/alfalfa/`.

- No prior finding was proven resolved by a new symbol in this pass. The prior report's central
  claims (perennial stand survives the year boundary, cuts regrow, hay spoilage is bounded) are
  re-verified as still present in source. Historical only; no old text is used as current proof.

## Findings (severity-ranked)

### AL-1 (Medium) — Late-seeding penalty compares a run day to a Jan-based day

- Location: `src/farmbench/engine/crop-quality.ts:571-590` (`alfalfaEstablishmentFactor`,
  `plantingDay > 250`), caller `src/farmbench/engine/crop-completion.ts:1049-1053`
  (`plantingDay: completedClock.day`).
- Evidence: **SV**.
- Clock mismatch: `completedClock.day` is the March-based run day (Mar 1 = 1), while 250 is Jan
  day 250 (Sep 7). Other timing callers explicitly convert with
  `janDayOfYearFromRunDay` (`crop-completion.ts:814`).
- Effect: seeding in September (run days ~190–200) takes no late penalty even when past the
  final planting day; the penalty starts around Nov 5 (run day 250). A winter seeding can be
  under-penalised.
- Fix: convert at the call site: `plantingDay: janDayOfYearFromRunDay(completedClock.day)`.
- Positive regression: seed on Sep 20 (Jan day ~263) → late factor < 1; seed on Aug 20 → factor 1.
- Negative regression: seed on the final planting day 250 → factor exactly 1 (boundary).

### AL-2 (Medium) — Stand-age factor is applied twice at harvest

- Location: `src/farmbench/engine/agronomy.ts:2001-2007` (daily management quality includes
  `alfalfaStandAgeFactor`), then `src/farmbench/engine/crop-quality.ts:981-984` →
  `#alfalfaForageQuality` (`:598-617`) multiplies the same `standAgeYears` factor again.
- Evidence: **SV**.
- Effect: `cumulativeQuality` already embeds the age factor as an average of daily management
  quality; the harvest overlay squares the age effect (e.g. age 4: 0.76 × 0.76 ≈ 0.58 before other
  factors), pushing old-stand hay to `sample` earlier than the documented single-factor model and
  feeding a lower sale price and NAV.
- Fix: apply age once. Preferred: keep it at harvest (`alfalfaForageQuality`) and remove it from
  the daily management quality, or pass `standAgeYears: 1` to the harvest overlay if the daily
  path is the authority.
- Positive regression: age-4 stand harvest quality equals `cumulativeQuality × 0.76 × delay/rain`
  (one factor).
- Negative regression: age-1 stand is unaffected (factor 1 in both paths).

### AL-3 (Low) — The published 0.65 stand-age floor is unreachable inside the stand's life

- Location: `src/farmbench/engine/crop-quality.ts:592-596` (`alfalfaStandAgeFactor` floor 0.65),
  stand life 4 years (`crop-completion.ts:1156`), expiry `agronomy.ts:1385-1390`.
- Evidence: **SV**.
- Effect: age 1→1.00, 2→0.92, 3→0.84, 4→0.76; the stand clears at the end of year 4, so 0.65 is
  only reachable if a stand outlives its valuation life. N5's "decays to the floor" cannot occur.
- Fix: steepen the decline to reach 0.65 at stand life (e.g. `1 − (age−1) × 0.117`) or document
  0.76 as the effective floor and remove the 0.65 claim.
- Positive regression: age-4 factor is 0.65 under the new curve.
- Negative regression: age-1 is still 1.0 and the factor is monotone.

### AL-4 (Low) — Cutting pressure never thins the stand; only a quality factor changes

- Location: no population/stand-health write from cutting in `crop-completion-harvest.ts:200-216`
  (the cut resets stage/GDD and increments `cutIndex` only); `crop-quality.ts:592-596` is pure.
- Evidence: **SV**.
- Effect: the prompt's "stand thinning" and N5 "thinned stand" are represented only as an age-quality multiplier; `targetPlantsPerAcre`/`populationFactor` are fixed at planting, so there is no persisted thinning, no density-led yield loss and no salvage decision based on it.
- Fix (or document): write a bounded `populationFactor` decline per cut-year (e.g. −2%/year after year 2), feed it to `yieldPotential`, and expose it in stand status; or explicitly document that thinning is modelled as quality only.
- Positive regression: after four cuts in year 3 the persisted population is below the planted target and yield reflects it.
- Negative regression: a year-1 stand keeps its planted population.

## Summary

| ID | Severity | Status |
|---|---|---|
| AL-1 | Medium | Open |
| AL-2 | Medium | Open |
| AL-3 | Low | Open |
| AL-4 | Low | Open |
