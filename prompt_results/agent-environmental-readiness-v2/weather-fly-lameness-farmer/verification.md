# Verification

## Method

Static review of `src/farmbench/` and the named `lat.md/` docs. No shell
execution and no live model provider (operator constraint); the fixed-seed
365-day persona was reasoned about from code paths.

## Sources checked

- Docs: `livestock-systems.md` (Welfare and husbandry, Housing and grazing, Predation and barn hygiene, Preventive herd health), `environmental-systems.md` (Worker safety, Manure storage), `nutrient-herd-detail.md` (Body condition and hazards), `weather.md`, `tool-domains.md`, `tool-catalog.md`.
- Code: `livestock-husbandry.ts` (`programmePenalties`, `shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`, `lamenessScoreForHerd`, `recordFootbath`, `herdDiscipline`), `predation.ts` (`checkBarnHygiene`), `livestock-depth.ts` (`bodyConditionScore`, `bcsTrend`), `livestock-tick.ts` (thermal), `tools/registry/animal-care.ts`, `tools/livestock/registry-livestock-parasites.ts`, `tools/registry/foundation.ts`.

## Reified checks behind the headline findings

- F-H1: `recordFootbath` returns `{ ...herd, parasiteProgramme: programme }`; `herdDiscipline` branches on `programme !== undefined` and the wet-month leg has no `programmeActive` guard.
- F-H2: a repo-wide grep of `SHEAR_HEAT_RECOVERY_SHARE` returns only its declaration.
- F-M1: `lamenessScoreForHerd` reads `footbathOrdinalFor`, wet, density, health/disease only; `checkBarnHygiene` writes `predation` fields.
- F-M2: `SHEAR_HEAT_RELIEF_MONTHS` appears only in the animal-care result building; `shearReliefActive` uses `SHEAR_RELIEF_DAYS`.

## Not verified

- Realized profit difference between a husbandry-managed and unmanaged herd over
  a fixed seed (needs a run, out of scope).

## Enhancement pass

Re-verified against current source (no runtime).

- **Re-verified:** `recordFootbath` (`livestock-husbandry.ts:158-165`); `herdDiscipline` branches (`:383-451`, `:548-564`); `programmePenalties` (`:865-931`); `lamenessScoreForHerd` (`:2018-2040`); `shearReliefActive`/`SHEAR_RELIEF_DAYS`/`SHEAR_HEAT_RELIEF_MONTHS`/`SHEAR_HEAT_RECOVERY_SHARE` (`:1801-1832`); `heatFactorForHerd` and `SPECIES_HEAT_RECOVERY_SHARE` (`livestock-ration.ts:983-1048`); `checkBarnHygiene` (`predation.ts:566-601`); `pestCount` consumers (`predation.ts:831,890`); `dip_footbath` (`animal-care.ts:1880-1923`); parasite `footbath` (`registry-livestock-parasites.ts:185-229`); shear result (`animal-care.ts:862-869`).
- **Could not be re-verified:** the realized cash/health difference between managed and unmanaged herds over a fixed seed (runtime not re-probed).
- **Grep/read queries used:** `SHEAR_HEAT_RECOVERY_SHARE|SHEAR_HEAT_RELIEF_MONTHS|SHEAR_RELIEF_DAYS|recordFootbath|programmePenalties|lamenessScoreForHerd|shearReliefActive`; `checkBarnHygiene`; `pestCount`; `heatFactorForHerd`; `applyPenRemediation`; `heatRecoveryShareFor|HEAT_RECOVERY`; reads of `livestock-husbandry.ts`, `livestock-ration.ts`, `predation.ts`, `animal-care.ts`, `registry-livestock-parasites.ts`.
- **Evidence-class summary:** 8 findings source-verified (5 confirmed originals, 2 corrected originals, 1 new); 0 runtime-probed; 0 committed-artifact; 0 historical.

Verdict unchanged: **Partial**.
