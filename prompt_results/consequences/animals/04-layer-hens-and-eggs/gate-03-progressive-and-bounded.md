# Gate 3 - Progressive and bounded

**Gate verdict: PASS WITH GAPS** - decay and accrual grow monotonically under clamps, but two
documented progressions (shell-quality loss, warm cold-chain) do not exist.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Omission over many Nights; `perform_species_chore choreId=collect_eggs`, `manage_livestock action=collect`. |
| Registration/availability predicate | Species detail is auto-created by the first chore; floor-egg aging runs with or without it. |
| Handler | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`, `#performSpeciesChore`; `src/farmbench/engine/livestock.ts#updateLivestock`. |
| Engine mutation | `litterConditionPct = max(0, litter - 2)` per Night (`LITTER_DECAY_PER_NIGHT`); health `-2` per Night below 40% (`LOW_LITTER_PCT`, `LOW_LITTER_HEALTH_PENALTY`); `floorEggAgeDays = min(21, age + 1)` (`FLOOR_EGG_MAX_AGE_DAYS`); `productUnits = collectableEggUnits(accrued, brokenPct)`; stored egg grade steps only `A -> B -> C` (`advanceSpeciesChoresNight` cold-chain block). |
| Scheduler/Night caller | `runNightDomainPasses` -> `advanceSpeciesChoresNight` (`labor-system.ts` line 548); egg accrual on every phase through the livestock TickSystem. |
| Persisted state | `speciesDetail.litterConditionPct` (0..100), `herd.healthPct` (0..100), `floorEggAgeDays/BrokenPct/ContaminationPct`, `broodyHead`, `productUnits`, inventory lot `grade`. |
| Observation/alert | `SPECIES_CHORE_MISSED`, `FLOOR_EGG_DEGRADED`, `EGG_COLD_CHAIN`, `EGG_STALE`, `poultry:shell:*` (below 80), `species:...:missed` alerts. |
| Recovery action | `perform_species_chore choreId=manage_litter` (+20 litter), `collect_eggs` (clears floor-egg seams), `dispose_contaminated_eggs`. |
| Buyer/disposal gate | `lotGradeHoldQuarantineBlock`, `UNSOUND_LOT_GRADES`, `eggLotContaminationShare`. |
| Ledger/NAV settlement | Egg lot book value and sale multiplier stages; no ledger entry from the litter/floor patch itself. |
| Exact source symbol | `floorEggDegradationFor`, `collectableEggUnits`, `broodinessSuppressionFor`, `FLOOR_EGG_MAX_BROKEN_PCT` 60, `FLOOR_EGG_MAX_CONTAMINATION_PCT` 50, `EGG_WARM_HAIRCUT_DAYS` 7, `EGG_WARM_SPOIL_DAYS` 14, `EGG_STALE_DAYS` 21. |
| Evidence class | source-verified. |

## What is proven

- **Litter**: decays exactly 2 points per Night, clamped at 0; the health debit is exactly 2 per
  Night while below 40%. `manage_litter` restores +20 capped at 100. This matches the prompt's
  "litter decays 2 points per night and debits health below 40%".
- **Floor eggs**: `floorEggDegradationFor` clamps age to 21, litter to 0..100, temperature to
  0..40; wet litter accelerates by 1.5, warmth by 0.5; broken and contamination shares are
  clamped to 60/50 and the loss is the union `100 - (100-broken)(100-contam)/100`, so no unit is
  subtracted twice. `collectableEggUnits` floors and never rounds up.
- **Integer settlement**: chore collection draws whole dozens (`dozens = min(floor(stockUnits/12),
  floor(layingHead*0.08))`); the `collect` path books whole egg units; sale revenue is
  `round(settledUnitCents * quantity / 12)`.
- **Storage grade**: the Night cold-chain block only ever steps the grade down (rank comparison
  `current >= stepped` returns the lot unchanged) and the notice id is day-unique, so a replay
  does not re-fire.
- **Cash**: every paid step (chore fee, feed, treatment) is an integer-cent ledger posting with a
  cash balance re-read from the ledger.

## What is not proven / gaps

- **Shell quality never decays progressively.** `shellQualityPct` is written only by
  `startForcedMolt` (minus 6), post-molt recovery (plus 4), and batch merges (minimum). Neither
  flock age (`layerAgeFactor` lowers lay only) nor feed/water shortfall lowers it, so the
  prompt's "stale feed and water reduce lay and shell quality" is half-implemented and the
  "egg grade decay" class is carried only by the stored-lot cold-chain path. FB-LY-04.
- **Warm cold-chain cannot progress.** `stored.holdingTempC` is never written on an egg lot, so
  `warm` is always false and only the 21-day stale step can fire. FB-LY-01 (still open from the
  prior audit).
- **Broodiness debit is dead state.** `broodyHead` is written but never read, so the documented
  bounded laying debit does not progress. FB-LY-06.
- No runtime was executed: growth over 365/730 days is derived from the formulas above, not observed.
