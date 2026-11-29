# Guardian dog — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** The dog is economically consequential through the live `assignGuardian`/`assignedGuardianReduction` predation seam, has no saleable product or money-mint path, and no lifecycle by design. The brief's `installPredatorControl` registration path is stale and several brief premises (no housing cap, care-task id) are wrong. Economic viability **not verifiable** (no dispatcher probe authorized).

- **Technical support:** the protective effect is source-verified; the advertised registration path is not (GD-01, High).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`animals.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; up to 4 dogs via `buy_livestock`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly functional (GD-03) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional (GD-03) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly functional (GD-04) |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional (GD-04) |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Lifecycle (none by design) | `stage-06-lifecycle-none.md` | Fully functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (GD-02) |
| 8 Products (none by design) | `stage-08-products-none.md` | Fully functional |
| 9 Sell/cull (N/A) | `stage-09-sell-cull.md` | Mostly functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/predation seam | `stage-12-profit-repeatability.md` | Partially functional (GD-01, GD-05) |

## Current findings (5)

GD-01 (High) brief's `installPredatorControl` registration path is stale — live seam is `assignGuardian`/`assignedGuardianReduction`; GD-02 (Medium) `walk_guardian_dogs` is a species chore, not a `CARE_TASK_SPECS` id; GD-03 (Medium) housing cap of 4 exists despite the brief's "no cap" premise; GD-04 (Low) no dedicated working-dog health/thermal model; GD-05 (Low) redundant legacy control refresh in the walk handler.

## Verified current (no finding)

- No saleable product, grade or receivable can be minted from a dog at source — no money-mint path.
- No growth curve, breeding window or ration entry for `guardian_dog`: fails safe rather than crashing.
- Yard siting is a persisted, consequential welfare/efficacy input (`livestock-welfare.ts`, `species-husbandry.ts#guardianWalkReduction`).

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
