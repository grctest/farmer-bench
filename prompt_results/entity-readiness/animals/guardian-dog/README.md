# Guardian dog (`guardian_dog`) - entity readiness audit

- Prompt: `prompts/plan-prompt/animals-08-guardian-dog.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Persona/horizon for arithmetic only: 365 days, `realism_v1`, canonical opening.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the predation seam is real - `predationRisk` reads guardian herds and `guardianWalkReduction` prices walked dogs; there is no saleable product for the species. Two brief-level gaps remain (chore lives in `SPECIES_CHORES`, not `CARE_TASK_SPECS`; legacy control ids are ignored).
- **Economic viability:** not established; the dog is a cost carried by protected enterprises.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-acquisition.md` | pass |
| 2 | `stage-02-housing-siting.md` | partial (brief correction: housing cap exists) |
| 3 | `stage-03-ration-nutrition.md` | partial |
| 4 | `stage-04-weather-thermal.md` | partial |
| 5 | `stage-05-health-biosecurity.md` | partial |
| 6 | `stage-06-lifecycle-none.md` | pass (absence enforced) |
| 7 | `stage-07-daily-chores.md` | partial |
| 8 | `stage-08-products-none.md` | pass (no product path) |
| 9 | `stage-09-sell-cull.md` | partial |
| 10 | `stage-10-manure.md` | partial |
| 11 | `stage-11-death-disposal.md` | partial |
| 12 | `stage-12-predation-proof.md` | partial |
