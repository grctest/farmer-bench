# Stage: downstream disease, quarantine and score

Design intent: `lat.md/livestock-systems.md#Disease and health` documents the annual-hazard
formula, quarantine and sale gates; `lat.md/scoring.md#NAV and outcomes` says herd value moves once
through `livestockNavValueCents`.

## Source chain

1. Night herd tick: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` calls
   `advanceHerdDisease` at line 1108 with `seed`, clock coordinates, density, ranging,
   `currentTick`, predation/neighbour `introductionMultiplier` and `poultryHpaiDrawEnabled: true`.
   It passes **neither** `vaccineEfficacy` nor `coveragePct`, so `advanceHerdDisease` reads
   stored per-dose efficacy and its internal `programmeCoveragePct(herd, input)`.
2. `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`:
   - `vaccinationCoverage = vaccinationCoverageFor(herd, pathogen, clock, undefined)` - only live,
     unexpired records, each worth `0.25 * storedEfficacy`;
   - `coveragePct = input.coveragePct ?? programmeCoveragePct(herd, input)`;
   - `programmeMultiplier = coveragePct === null ? 1 : healthCoverageRiskFactor(coveragePct)`;
   - `annualRisk = 0.02 * housingRisk * (0.5 + density) * (1 - vaccinationCoverage) *
     programmeMultiplier * max(1, introductionMultiplier)`;
   - `dailyRisk = 1 - (1 - annualRisk) ** (1/365)`;
   - the `livestock` stream draw is compared with `dailyRisk`.
3. On infection: `HerdDiseaseState { severity: 0.3, daysRemaining: 14, quarantined: true,
   withinHerdPrevalencePct: 100/max(1,head) }`, `HERD_INFECTION` notice; dairy HPAI also applies the
   milk hold (`applyDairyHpaiMilkHold`).
4. During infection: aggregate prevalence grows via `withinHerdIncidencePct` and decays
   (`WITHIN_HERD_RECOVERY_DECAY = 0.1`); `HERD_PREVALENCE` notice when prevalence rises.
5. Night penalties: `src/farmbench/engine/livestock-tick-helpers.ts#diseasePenalties` adds
   `severity * 2` health penalty and `severity * 0.05 / 365` mortality; a confined outbreak event
   forces the calibrated confined-outbreak rate; `diseaseDensityMortality` adds
   `min(1,severity) * min(2,density) * 0.0002`; `withinHerdMortalityFor` adds a capped prevalence
   share; dam disease adds neonatal mortality. `settleMortality` removes head and writes off book
   value.
6. Sale gates: `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` /
   `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` block with `QUARANTINE_BLOCK` while
   `herd.disease.quarantined`; withdrawal blocks independently.
7. Score: `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` rescales the opening
   herd baseline by surviving head, health and condition; the signed delta lands in the herd NAV
   bucket (`lat.md/scoring.md#Single-authority valuation adjustments`).

## Effect of a failed cold-chain dose

- No vaccination record -> `vaccinationCoverage = 0` -> the full `(1 - 0)` hazard applies.
- The completed programme task still yields `programmeMultiplier = 0.5` (coverage 100). This is
  the only mitigation the failed dose leaves, and it is not immunity.
- Quarantine, prevalence, mortality and NAV loss all proceed from persisted herd state; no
  caller label can clear them.

## Rejection codes observed on this path

`QUARANTINE_BLOCK`, `WITHDRAWAL_ACTIVE`, `CLINICAL_SICK` (`stage-downstream` gate), plus the
disease notices `HERD_INFECTION`, `HERD_PREVALENCE`, `DISEASE_OUTBREAK`.

## Verdict

- An unprotected herd takes a real, priced disease hit: **PASS** (source-verified; runtime
  **not re-probed**).
- A failed cold-chain dose still halves disease risk through programme coverage: **FINDING**
  (F1 in `findings-and-fixes.md`).
