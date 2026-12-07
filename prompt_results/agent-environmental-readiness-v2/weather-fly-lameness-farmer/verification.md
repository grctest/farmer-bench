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
