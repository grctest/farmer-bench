# Verification

Static re-verification on **2026-12-29** against the current `src/` and
`lat.md/` tree. No runtime probe (no fixed-seed dispatcher run), no `bun test`,
no full check chain, no live model provider. Probe scenario recorded but not run:
seed `farmbench-tmr-ration-audit-01`, ruleset `realism_v1` / detail `individual`,
opening `buildStartingState(catalog)`, horizon 365 days / 1,460 ticks.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/` (excl. tests) | Line |
|---|---|---|---|---|---|
| `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` | present | present | yes | 12 | 52 |
| `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS` | present | present | yes | 10 | 92 |
| `src/farmbench/engine/livestock-ration.ts#evaluateRation` | present | present | yes | 15 | 195 |
| `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` | present | present | yes | 4 | 444 |
| `src/farmbench/engine/livestock-growth.ts#dailyGainCeilingKg` | present | present | yes | 7 | 206 |
| `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents` | present | present | yes | 13 | 1098 |
| `src/farmbench/engine/scoring.ts#computeNav` | present | present | yes | 42 | 1141 |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | present | present | yes | 3 | 173 |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeLivestockSpeciesId` | present | present | yes | 11 | 167 |

## Files cited and present

- `src/farmbench/engine/livestock-ration.ts`
- `src/farmbench/engine/livestock-growth.ts`
- `src/farmbench/engine/dairy-operations.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/calibrated-livestock.ts`
- `src/farmbench/engine/livestock-nutrition.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-tick-helpers.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/state/storage-state.ts`
- `src/farmbench/engine/state/foundation-seams.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-foundation.ts`
- `src/farmbench/engine/state/invariants-livestock.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/tools/registry/inputs.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/livestock/livestock.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/catalog/data/products/feed.json`
- `src/farmbench/catalog/data/animals/animals.json`
- `src/farmbench/catalog/products.ts`
- `src/farmbench/engine/input-market.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/livestock-systems.md#Nutrition and growth` (`##` at line 51) | yes |
| `lat.md/livestock.md#Dairy and processing` (`##` at line 89) | yes |
| `lat.md/catalog-domains.md#Products, markets, and finance` (`##` at line 31) | yes |
| `lat.md/finance.md#Ledger` (`##` at line 9) | yes |

## Re-check of the prompt's "Current implementation notes"

| Claim | Status | Evidence |
|---|---|---|
| `normalizeCalibratedSpeciesId` is the species-identity authority for ration paths | **not accurate** — it is not called by `livestock-ration.ts`; it also has no `dairy_cow` mapping; only `normalizeLivestockSpeciesId` is used (feed hazards) | `livestock-ration.ts:7`, `:357`; `calibrated-livestock.ts:150-177` |
| `evaluateRation` reads the persisted wagon-mix list | yes for a lot fed via `manage_livestock` (4th arg `persistedMix`); the Night pass reads `feedLot.components` (the persisted list) | `registry-livestock.ts:607-616`, `:646-652`; `livestock-husbandry.ts:283-287` |
| Completeness scales gain/milk volume | yes — `gainMultiplier`/`yieldMultiplier` | `livestock-husbandry.ts:290-311` |
| Label-only TMR is a 0.75 substitute | yes — and a *component-declared* TMR is still 0.75 (TMR-02) | `livestock-ration.ts:243-251` |
| Feed lots uniquely identified | yes — `TMR-<year>-<day>-<postings+1>` + duplicate-id invariant | `inputs.ts:1093`; `invariants.ts:1462`, `:1514` |
| Feed consumed at most once | yes — lot quantity debited on feed | `registry-livestock.ts:870-927` |
| Catalog price authority | yes — no caller price read; catalog base price used | `inputs.ts:166-461`; `input-market.ts:595` |
| Closed schemas | yes for `mix_tmr` (`additionalProperties: false`); `order_input` uses a closed generated schema | `inputs.ts:606-648`; `schema-extras.ts` |
| Non-destructive rejections | yes — refusals return the input state unchanged | `inputs.ts:678-699`, `:797-847`; `registry-livestock.ts:668-688` |
| Observation coverage | partial — `herd.ration` + `tmrMixing` exist; `fedTMRUntil*` is not projected | `observe-alerts.ts:4955-4967`; `observe.ts:5527-5552` |
| Invariant coverage | partial — `fedTMRUntilYear/Day` date validated (`invariants-livestock.ts:128`); `feedLot.components` validated (`invariants-foundation.ts:183-187`); no `tmrMix` field validation | `invariants-livestock.ts:128`; `invariants-foundation.ts:183` |
| TMR-01 caller `transitionDays` evasion | **still open** | `registry-livestock.ts:695-702` |
| TMR-02 component-fed TMR scores 0.75 | **still open** | `livestock-ration.ts:243-251` |
| TMR-05 top-dress stamp at mix time | **still open** (plus unwrapped response day and no observation) | `inputs.ts:1123-1146`, `:1176` |
| TMR-06 fat/protein advisory-only | **still open** (`rationBasis: 'volume-only'`) | `dairy-operations.ts:1098-1131` |
| TMR-07 economics not evidenced | **still open** (no fixed-seed probe run) | this report |

## Summary

- Source symbol anchors: 9 checked, 0 missing, 0 unexported.
- Source files cited: 25 checked, 0 missing.
- lat.md references: 7 checked, 0 unresolved.
- Zero-caller source anchors: 0 (all cited symbols are live on a public tool or
  Night path).
- Runtime behaviour: **not re-probed**; no `runtime-probed` claim is made.
- Verdict basis: source-verified defects TMR-01/02/03/04/05/06/08 and the
  evidence gap TMR-07; overall **Partially functional**.


---

# Post-implementation verification (2027-01-01)

All commands run from `/workspace/farmer-bench` on the current working tree.
Only narrow, targeted checks were run (per run instructions).

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/input-tmr-ration.test.ts` | **11 pass, 0 fail** (46 expect calls) — new TMR regression suite |
| `bun test tests/unit/entity-readiness/equipment-tmr-mixer.test.ts tests/ration-copper-safety.test.ts` | **27 pass, 0 fail** (137 expect calls) |
| `bun test tests/unit/engine/enh-slice-01b.test.ts tests/unit/engine/automation-effects-model.test.ts` | **17 pass, 0 fail** (80 expect calls) |
| `bun test tests/dairy-observation.test.ts` | **7 pass, 0 fail** (38 expect calls) |
| `bun prompt_results/entity-readiness/input/tmr-ration/probes/tmr-economics-probe.ts` | JSON arm results, see below |
| `bunx biome check tests/unit/entity-readiness/input-tmr-ration.test.ts prompt_results/entity-readiness/input/tmr-ration/probes/tmr-economics-probe.ts` | 2 warnings, 0 errors |

Pre-existing, unrelated failures observed on the same tree (not caused by this
entity): `tests/unit/engine/livestock-husbandry-rewards.test.ts` (2 failures:
`cattle mineral fed to sheep books the dose and poisons on a curve` —
`manage_livestock action=minerals` now returns `COPPER_TOXICITY` instead of
`OK`; `cold brooders smother chicks` — head 300 not < 300),
`tests/unit/engine/livestock-nutrition-water.test.ts` (1 failure:
`a urea lot zeroes the usable ration`), and a concurrent edit to
`src/farmbench/engine/water-rights.ts` temporarily breaking import of several
suite files (`FROST_CROP_HARDINESS_C` used before initialization). These are
outside this report's scope and were left to their owning workers.

## Fixed-seed economics lens output (14-night short form)

`seed: farmbench-tmr-ration-audit-01`, opening `buildStartingState(catalog)`,
all arms own the same `tmr_mixer` (capital cancels).

| Arm | Milk units | NAV delta (c) | Milk value (c) | Total value delta (c) | Health % | Top-dress |
|---|---|---|---|---|---|---|
| complete (4 components) | 574.97 | 81,182 | 10,924 | 92,106 | 90.8 | true |
| label-only (0.75) | 479.14 | 70,961 | 9,104 | 80,065 | 90.4 | true |
| hay control | 435.59 | 78,576 | 8,276 | 86,852 | 90.4 | false |

Negatives: `mixWithoutFeedStampsTopDress: false`,
`mixedLotCalibrationDebitPct: 0.1`, `calibratedDebitPct: 0`.

The complete-TMR arm is ahead of the hay control on milk volume and NAV delta,
and ahead of the label-only arm on both, confirming the published completeness
haircut and the top-dress are consequential.
