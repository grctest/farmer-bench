# Consequence audit — dry bean

Scope: the `dry_bean` stand, pod shatter, drying/storage, the shared Sclerotinia path with
`sunflower`, and the buyer outlets. Runtime behaviour was **not re-probed**.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon 365 days (730 for rotation/pathogen and year-boundary claims),
`realism_v1` for zone/weather seams. Evidence: **source-verified**, **committed-artifact**,
**historical** (leads only). No **runtime-probed** claims.

## Overall verdict

**Partially functional.** Technical: pod-shatter, Sclerotinia timing, the moisture gate and the
drying profile are wired. Economic: the 2,000 lb/ac lot at 35¢/lb cannot be asserted without a
dispatcher probe, and the pod-shatter magnitude is defective (finding D1).

### Enhancement pass

- Overall verdict: **Partially functional -> Partially functional** (unchanged; the technical
  result is weaker than stated because the zoned harvest path bypasses the settlement surface).
- Finding counts: **2 confirmed / 0 corrected / 0 invalidated / 3 new** (see
  `findings-and-fixes.md#Enhancement pass summary`).
- Material deltas: standard-mode fields are zoned, and the zoned harvest path never calls
  `dryBeanPodShatterLb`, `sclerotiniaTimingGrade`, moisture/delay settlement, the continuous-corn
  ceiling, or the Sep 20-Oct 20 window (NEW-01); the `unharvested_dry_bean` marker can never be
  written (NEW-02); zone lot ids are not year-unique (NEW-03). No runtime probe was run.

## Key source-verified anchors

- Catalog `src/farmbench/catalog/data/crops/dry_bean.json`: GDD 10/30/1100, plant May 15–Jun 20
  (opt May 25–Jun 5), harvest Sep 20–Oct 20, 2,000 lb/ac, 35¢/lb, 105,000 seeds/ac, 0.875 stand,
  N ref 40, `storage_sensitive`, water peak `pod set`.
- Ky `dry_bean: { overall: 0.9, 'pod set': 1.15 }` (`src/farmbench/engine/yield.ts:210`); stage map
  `grain_fill → pod set` (`yield.ts:281`).
- Pod shatter: `DRY_BEAN_SHATTER_DEADLINE_DAY = 234`, `DRY_BEAN_SHATTER_MAX_LB = 400`,
  `dryBeanPodShatterLb` (`src/farmbench/engine/crop-quality.ts:2093`–`2114`); consumed at
  `src/farmbench/engine/crop-completion-harvest.ts:1128` and `observe-alerts.ts:1347`.
- Sclerotinia: `sclerotiniaTimingGrade` (`crop-quality.ts:2050`) consumed at
  `crop-completion-harvest.ts:1064`; `sclerotiniaDiseasePressure` (`pests.ts:569`).
- Handling: `grain` profile, safe storage 15%, drying gate 18%, severe moisture 22%, max drying air
  35 °C (`src/farmbench/catalog/data/grain-handling.json:160`).
- Severe moisture default `DRY_BEAN_SEVERE_MOISTURE_PCT` in `market-sale-paths.ts:502`.
- Settlement: `settledLotPriceCents` (`market-sale-paths.ts:474`), `buildSettlementTicket`
  (`elevator.ts:916`).

## Technical vs economic

- Technical: **supported** for the wiring; **defective** for shatter magnitude (D1).
- Economic: **plausible, not re-probed**.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
