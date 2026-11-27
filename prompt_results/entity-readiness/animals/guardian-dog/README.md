# Guardian dog — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** The predation seam is real, but the prompt's advertised wiring (`installPredatorControl`) is not how current source registers a guardian dog. Economic viability **not verifiable** without runtime.

## Recorded context

- **Seed:** `batch025-guardian` (fixed, recorded; no dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`animals.json`), no live model provider.
- **Opening scenario:** custom farm; up to 4 dogs at 40000¢/head; protected herd opted into predation; 4 phases/day, 365-day horizon.
- **Evidence:** source-verified throughout; no `runtime-probed` claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional |
| 3 Ration/nutrition (no ration table) | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Lifecycle: none by design | `stage-06-lifecycle-none.md` | Fully functional |
| 7 Daily chores (`walk_guardian_dogs`) | `stage-07-daily-chores.md` | Mostly functional |
| 8 Products/grading: none | `stage-08-products-none.md` | Fully functional |
| 9 Sell/cull: not applicable | `stage-09-sell-cull.md` | Fully functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/predation seam repeatability | `stage-12-profit-repeatability.md` | Partially functional |

## Top source-verified findings

- **GD-01 (High):** `installPredatorControl` does **not** accept `guardian_dog` (`PREDATOR_CONTROLS` has only electric_fence/night_penning/lighting/trap; `installPredatorControl` returns `UNKNOWN_PRODUCT`). The live seam is `assignGuardian` → `herd.predation.guardianHerdIds` → `assignedGuardianReduction`/`predationRisk` → `advancePredationNight`.
- **GD-02 (Medium):** `walk_guardian_dogs` is **not** in `CARE_TASK_SPECS`; it lives in `SPECIES_CHORES` (`species-husbandry.ts:136`) and is exposed via `perform_species_chore`.
- **GD-03 (Medium):** a housing cap **does** exist (`HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP = 4`); the prompt's "deliberately no cap entry" is stale. The cap makes a fifth dog fail safely with `WORKING_DOG_LIMIT_EXCEEDED`.

See `findings-and-fixes.md` and `verification.md`.
