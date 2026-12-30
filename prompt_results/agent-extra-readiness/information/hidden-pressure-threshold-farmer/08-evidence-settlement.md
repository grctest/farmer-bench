# Stage 8 — Evidence and settlement

## Contract from the docs

- `lat.md/precision-agronomy.md#Vertebrate pests`: `wildlifeFieldFactor`
  "feeds `agronomy.ts#fieldPestQuality` as an optional trailing factor"; "Hidden
  pressure stays authoritative after sightings go stale."
- `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`: aggregate
  damage is capped at `MAX_WILDLIFE_DAMAGE_SHARE` (0.18).
- The component's deliverables: "does threshold-driven treatment change yield
  and cash, not just a notice?"

## Code path verified (live-caller chains)

- Settlement: `applyHarvestCompletion` / zone commit
  (`src/farmbench/engine/crop-completion-harvest.ts`, `crop-zone-commit.ts`)
  → `fieldPestQuality(..., wildlifeFieldFactor(field, completedClock, seed))`
  at `src/farmbench/engine/agronomy.ts:1777` and `:2275`
  → `DailyQualityAccumulator.pestQuality` (`agronomy.ts:2066`)
  → accumulated quality → harvest grade/yield.
- `fieldPestQuality` multiplies quality by `wildlifeFactor`
  (`src/farmbench/engine/agronomy.ts:1089`).
- Cash: `install_wildlife_control` posts `crop_protection` debit / `cash`
  credit (`engine/wildlife.ts:805-817`); `scout_wildlife` posts the same for the
  scouting fee (`tools/registry/wildlife.ts:94-112`).
- Fine-grained sunflower bird damage is a second settlement channel:
  `birdDamagePctForExposure` (`engine/wildlife.ts:539`) is read by
  `crop-completion-harvest.ts:1315` and `crop-zone-commit.ts:554`, reduced by
  netting via `wildlifeDamageRemainingForSpecies`.

## What works (seed 1 evidence)

From `probes/probe-03-dispatcher-loop.seed1.out` and
`probes/probe-05-threshold-settlement.seed1.out`:

- **Cash moves and the ledger balances.** `install_wildlife_control`
  bird_netting at 40 ac cost 136,000¢ (cash −136,000, ledger delta +1,
  `crop_protection` debit 136,000 / `cash` credit 136,000).
- **The damage factor is real and changes with treatment.** Day 110 corn,
  seed 1: no seam → factor 1; seam → 0.973; after bird netting → 0.977.
  `get_wildlife_status` reports the same numbers to the agent.
- **The factor reaches the settlement quality path.** `fieldPestQuality` on
  the same seed/day goes `0.75` (no wildlife) → `0.72975` with the wildlife
  factor (`ratio 0.973`) → `0.73275` after netting (`ratio 0.977`).
- **The threshold changes settlement, not just display**: at day 300 the only
  species pressure (deer 0.13) is below the 0.1316 threshold and the factor is
  exactly 1 (`probe-05`), while day 110 above-threshold species produce 0.973.
- **Harvest settlement** recomputes the factor at completion
  (`agronomy.ts:1777/2275`), so a treatment completed before harvest improves
  the settled grade.

## What is broken or missing

- The loop is not verified end-to-end through a real harvest in this pass: a
  full-year dispatcher run is ~10 s+ per simulated day in this environment
  (committed `realism/bench/bench.json` reports 2,407,857 ms for seed 1), so
  the seed-1 evidence here is a patched-state day-110/120/145/300 sequence plus
  the published full-year seed-1 artifact (`finalStateHash:
  a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`). See
  [verification.md](verification.md#365-day-limitation).
- **The threshold floor makes the settlement curve discontinuous** (F-06):
  sub-threshold pressure is zeroed at settlement rather than pro-rata, so a
  field can have a live hidden draw and full quality.
- **The advisory damage factor leaks the hidden draw** (F-03), and the
  recommendation block leaks the hidden draw when stale (F-01/F-02).

## Fixes

- Add a reduced-horizon settlement regression that plants, scouted and treats,
  advances only the needed days, harvests, and asserts the harvested lot
  quality/cash delta includes the wildlife factor.
- Smooth or document the threshold floor and stop publishing hidden-truth
  damage factors on stale reads.
