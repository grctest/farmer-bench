# Consequence audit - sorghum

Fresh source-only audit of `sorghum` (GDD base 10 / upper 38 / 1300 C-days, no
vernalization; plant May 15-Jul 5, optimum May 25-Jun 20; harvest Sep 15-Oct 31;
110 bu/ac ceiling, 450 c/bu catalog reference; 70,000 seeds/ac at 0.85 stand; N
reference 100 lb/ac; flags `stubble_crop`, `storage_sensitive`; water peak boot;
explicit `WATER_STRESS_KY.sorghum.overall = 0.65`). The prompt's nominal path is
`prompt_results/consequences/crops/sorghum/`; this rerun was assigned
`prompt_results/consequences/crops/06-sorghum/`, used here. The older run under
`crops/sorghum` was historical only.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; no runtime draws made) |
| Ruleset | `standard` (no zones/grid) |
| Opening scenario | standard diversified farm with opening fields |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary rows |
| Runtime | **not re-probed** - no dispatcher probe, test, lint, typecheck, `lat check` or provider was run |

## Evidence classes

- **source-verified** - read in current source (`file#symbol`).
- **committed-artifact** - catalog JSON and `lat.md/`.
- **runtime-probed** - none in this audit.
- **historical** - prior audits/prompt text only.

## Overall verdict

**Partially functional.** Technical support: the explicit drought hedge is real
and live - `waterStressCropIdFor('sorghum')` maps to `sorghum`, and
`etWaterQualityCounterfactual` -> `etDeficitYieldFactor` -> `kyForCropStage`
reads `WATER_STRESS_KY.sorghum.overall = 0.65` (corn is 1.3), so a sorghum crop
loses less yield per ET deficit than corn on the same site. Sorghum uses its own
32/56 lb/bu grain-handling profile, the 38 C heat ceiling, frost kill,
calibrated late-planting tiers, storage-sensitive Night spoilage, grade aging,
sale refusal and settlement.

Gaps: the Sep 15-Oct 31 harvest window is advisory; an unharvested or
terminated sorghum year leaves no carryover marker or history row; the market
spot base (500 c/bu) disagrees with the catalog reference (450 c/bu); the zoned
path omits the generic shatter curve; and elevator shrink is null. Economic
result: the drought-hedge comparison is correct in source, but valuation and
abandonment are looser than the prompt's 450 c/bu and consequence framing.

Severity counts: Critical 0 - High 1 - Medium 3 - Low 1.

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Catalog calendar, GDD, seeding and economics provenance are `confidence:
  low`; magnitudes are estimates.
- No runtime probe: the Ky comparison and the late-plant/frost trajectory are
  source-derived only, not executed.
- `corn` and `soybean` are comparison/rotation crops only.
- `realism_v1` hot/dry-site and frost-tail seams were read in source but not
  run.
