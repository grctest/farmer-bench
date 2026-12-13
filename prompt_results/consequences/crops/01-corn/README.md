# Consequence audit - corn

Fresh audit of the `corn` crop (`gdd 10/30/1425`, plant Apr 15-Jun 5, harvest
Sep 20-Nov 10, 220 bu/ac ceiling, 460 c/bu, flags `row_crop`, `stubble_crop`,
`storage_sensitive`) and its direct alias/comparison crops (`corn_early`,
`soybean` rotation partner). The prompt's default deliverable path is
`prompt_results/consequences/crops/corn/`; this rerun was assigned
`prompt_results/consequences/crops/01-corn/`, used here. Prior audits under
`crops/corn` were treated as historical leads and re-adjudicated.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified; no runtime draws made) |
| Ruleset | `standard` |
| Opening scenario | standard diversified farm with opening fields/zones |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary and next-season claims |
| Runtime | **not re-probed** - no dispatcher probe, test, lint, typecheck, `lat check` or provider was run |

## Evidence classes

- **source-verified** - read in current source (`file#symbol`).
- **committed-artifact** - catalog JSON and `lat.md/`.
- **runtime-probed** - none.
- **historical** - prior audit/prompt text only.

## Overall verdict

**Partially functional.** Technical support: planting, GDD/stage advancement,
ET-deficit water stress, frost stand failure, harvest work orders, moisture and
grade settlement, bin storage decay, pest pressure and sale paths are implemented
and wired. The unharvested-stand carryover, early-planting penalty, harvest-window
enforcement and free termination remain open (findings below). Economic result:
yield and grade are state-derived from the catalog ceiling, but a skipped harvest
year is invisible to the continuous-corn penalty and the next crop's fitness, so
neglect can be economically cheaper than it should be.

Severity counts: Critical 0 - High 1 - Medium 4 - Low 1 (plus one prior finding
resolved).

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Calendar, GDD, seeding and economics provenance are `confidence: low` in the
  catalog; magnitudes are estimates, not calibrated truth.
- No runtime probe: stand, yield, moisture and spoilage trajectories over 365/730
  days are source-derived only.
- `corn_early` is a separate prompt/audit; this audit only uses it as an alias
  control where corn's code branches on it.
