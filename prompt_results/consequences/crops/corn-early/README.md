# Consequence audit — corn (early hybrid)

Scope: `corn_early` and its direct alias/comparison crops (`corn`, `soybean`), per `prompts/consequences/crops/02-corn-early.md`. Re-derived from the current `src/` and `lat.md/` tree on 2026-12-29.

## Run identity

Default audit identity (no runtime probe authorised):

| Field | Value |
|---|---|
| Seed | 1 (repeat checks: 2, 3) |
| Ruleset | `standard` |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 for year-boundary and next-season claims) |
| Microclimate override | `realism_v1` for frost-pocket claims |

## Evidence classes used

- **source-verified** — read directly from current `src/` (the bulk of this report).
- **committed-artifact** — read from committed catalog JSON / `lat.md` (e.g. `corn_early.json`, `corn.json`, `varieties.json`, `grain-handling.json`, `seed.json`, `seed_skus.json`).
- **historical** — prior `prompt_results/` only; used to build the "Resolved since prior audit" list, never as proof.
- **runtime-probed** — none. No public-dispatcher probe was authorised.

## Overall verdict

**Partially functional.**

The hybrid's consequence chain is source-verified end to end: a distinct calibrated planting window (`CALIBRATED_PLANTING_WINDOWS.corn_early` 105–125, not the full-season `corn` 110–125) and GDD target (1250 vs 1425), frost/crusting/drought/heat/disease channels, harvest moisture/drydown, inherited `corn` storage/drying/spoilage, `settledLotPriceCents` valuation and refusal, the 195 bu/ac ceiling and the −4% seed cost. Three concrete `corn_early`-identity gaps prevent full consequence coverage:

1. **High** — `REPLANT_TRIGGERS` (`src/farmbench/engine/timing-curves.ts`) has no `corn_early` entry, so a thinned/crusted hybrid stand never sets `replantRecommended`, `get_replant_advice` cannot report a trigger, and `plant_field` refuses the field as `FIELD_OCCUPIED` unless the stand reaches `stage: failed`.
2. **Medium** — `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts`) has no `corn_early` entry, so a never-harvested hybrid stand writes no year-boundary unharvested carry-over marker and imposes no next-season carry-over fitness penalty.
3. **Medium** — `get_crop_guide` matches the handling profile by exact `crop_id` (`src/farmbench/tools/registry/observability.ts`), so for `corn_early` it returns `handlingProfile: null`, `safeStorageMoisturePct: 15.5` (zone fallback) and `testWeight: null`, disagreeing with the inherited `corn` profile (13–15%, 56 lb/bu) used by drying/storage/settlement.

### Technical-support result

Partially functional. Every prompt anchor resolves in the current tree; the shared planting, stress, harvest, storage, settlement, ledger and NAV paths are wired to `corn_early` (directly or through explicit aliases). The gaps above are reachable identity-coverage defects, not broken physics. `lodgingLossFactor` and `waterStressFactor` are advisory-only by design (`ADVISORY_LOSS_FACTOR_LABELS`); the live paths are `lodgingStressFactor` and `WATER_STRESS_KY`/`etDeficitYieldFactor`.

### Economic result

Source-verified only; not re-probed. Derivable from source/catalog:
- Seed cost: engine variety `corn_early_95rm` = 9,408¢/ac vs full-season `corn-95rm` 9,800¢/ac (−4%), and catalog `seed_cost_premium_pct` −4% via `varietySeedCostCentsPerAcre`.
- Ceiling: 195 bu/ac (`corn_early.json`) is consumed by `yieldPotential` from `crop.yield_ceiling.quantity`; aliases never override it.
- Price: 460¢/bu, and `marketCrop('corn_early') === 'corn'` keeps grain-handling, grade, moisture and refusal pricing on the same published `corn` profile.
- No re-probe of actual P&L was performed.

## Per-crop coverage matrix

| Crop / current id | Identity and catalog flags (committed-artifact) | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `corn_early` early hybrid | GDD 10/30/1250; plant Apr 10–May 25 (opt Apr 15–May 5); harvest Sep 5–Oct 15; 195 bu/ac; 460¢/bu; 33,500 seeds/ac; 0.955 stand; flags `row_crop`/`stubble_crop`/`storage_sensitive`; variety `corn_early_95rm` | source-verified (frost/crusting/stand loss) | source-verified (timing, GDD, disease, shatter) | source-verified (host group `corn_row_crop`, weed pressure, bin) | partial (stand persists; unharvested marker missing) | partial (alerts exist; crop-guide profile null; thin-stand replant alert cannot fire) | partial (thin-stand replant blocked; failed-stand replant reachable; drying/spray reachable) | source-verified (inherited corn profile; 195 ceiling; IP off-type gate) | source-verified (single post, replay-idempotent) | **Partially functional** |
| `corn` full-season control | GDD 1425; 220 bu/ac; Sep 20–Nov 10 | n/a | n/a | shared host group / continuous-corn penalty | same `UNHARVESTED_HISTORY_MARKERS` gap (only pumpkin/dry_bean marked) | n/a | n/a | n/a | n/a | comparison / alias source |
| `soybean` rotation partner | legume | n/a | rotation legacy | shares `rotationPathogenPressure` | n/a | n/a | n/a | n/a | n/a | comparison |

## Coverage caveats

- No runtime probe, test, lint, typecheck, `lat check` or provider was executed (per prompt §1.5 and §9).
- `corn_early` has a **provisional** RMA profile (`RMA_CROP_PROFILES.corn_early`, APH 187.2, final planting day 155), so the prompt's "non-RMA final-planting claim" is not supported by current source: the hybrid is provisionally RMA-covered.
- The `corn_early` 55% disease rating is higher than the full-season `corn_full_110rm` rating (45%) in `catalog/varieties/varieties.json`; the prompt's "55% disease rating" is a published variety value, not an absolute weakness versus the control. At settlement both corn ids use `PEST_PROFILES.gray_leaf_spot` (max loss 0.18); the variety resistance (55%) only scales the agronomy stress weight (`pestWeight`).
- `corn_early` is intentionally not in `SPECIALTY_CROP_IDS` (grain crop, not root/specialty); it is in `STORAGE_SENSITIVE_CROP_IDS`.
- Prior `prompt_results/` for this crop contained only symbol-existence checks and no findings; those files were overwritten by this pass.

## Report contents

- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md) … [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
