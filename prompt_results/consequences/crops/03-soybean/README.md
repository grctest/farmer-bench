# Consequence audit - soybean

Fresh source-only audit of `soybean` (`gdd` base 10 / upper 30 / 1200 C-days, no
vernalization; plant May 10-Jun 25, optimum May 20-Jun 5; harvest Sep 25-Nov 15;
70 bu/ac ceiling, 1,150 c/bu; 140,000 seeds/ac at 0.875 final stand; N reference
30 lb/ac with a 40 lb/ac credit; flags `row_crop`, `stubble_crop`,
`pollination_dependent`, `storage_sensitive`). Both roles are audited: the
harvested oilseed and the rotation partner that banks nitrogen and a +2%
quality credit for the next crop. The prompt's nominal deliverable path is
`prompt_results/consequences/crops/soybean/`; this rerun was assigned
`prompt_results/consequences/crops/03-soybean/`, used here. The older run under
`crops/soybean` was treated as historical only.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; no runtime draws made) |
| Ruleset | `standard` |
| Opening scenario | standard diversified farm with opening fields/zones |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and rotation claims |
| Runtime | **not re-probed** - no dispatcher probe, test, lint, typecheck, `lat check` or model provider was run |

## Evidence classes

- **source-verified** - read in current source (`file#symbol`).
- **committed-artifact** - catalog JSON and `lat.md/`.
- **runtime-probed** - none in this audit.
- **historical** - prior audits/prompt text only, never used as proof.

## Overall verdict

**Partially functional.** Technical support: soybean planting windows and the
calibrated late-planting tiers, soil-temperature gate, frost stand failure,
GDD/stage phenology, pod-fill water stress, light pollination, calibrated
soybean shatter below 11% moisture, storage-sensitive Night spoilage, grade
aging, sale refusal and settlement are implemented with live callers. The
rotation leg (40 lb/ac N banked at harvest, +2% successor quality) is also
live, with a no-stacking guard for consecutive soybean.

Open gaps are in the failure boundary, not the happy path: the catalog harvest
window is a warning rather than a hard gate for soybean; an unharvested soybean
stand is neither marked nor priced into the following season and leaves no
planting history row; `terminate_crop` clears a stand for free; and the
identity-preserved premium is not conditioned on the lot's realized grade or
moisture. Economic result: a normal harvest season is economically coherent,
but skipping the harvest or terminating the stand can be cheaper than it
should be, and a spoiled programme lot can still collect the premium.

Severity counts: Critical 0 - High 2 - Medium 3 - Low 1.

## Files

`gate-01-triggerable-and-reachable.md` through
`gate-10-repeatable-and-economical.md`, `causal-chain-matrix.md`,
`findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Catalog calendar, GDD, seeding and economics provenance are `confidence:
  low`; magnitudes are estimates, not calibrated truth.
- No runtime probe: stand, yield, moisture, spoilage and rotation trajectories
  over 365/730 days are source-derived only. Every claim about a dispatcher
  path succeeding is marked not re-probed.
- Soybean is `storage_sensitive` but not in `SPECIALTY_CROP_IDS`; the
  programme label rides on `field.specialtyIdentity` / lot `specialtyIdentity`
  instead. `ip_soybean` and `high_oleic_soybean` are the two programmes audited.
- `corn` and `alfalfa`/`cover_mix` are used only as rotation/comparison
  partners; their own audits are separate prompts.
- The `realism_v1` pollination and late-autumn moisture seams were read from
  source but not executed.
