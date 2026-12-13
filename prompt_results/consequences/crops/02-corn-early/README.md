# Consequence audit - corn (early hybrid)

Fresh audit of `corn_early` (`gdd 10/30/1250`, plant Apr 10-May 25, optimum Apr
15-May 5, harvest Sep 5-Oct 15, 195 bu/ac ceiling, 460 c/bu, flags `row_crop`,
`stubble_crop`, `storage_sensitive`, 55% disease rating / -4% seed premium on SKU
`corn_early_95rm`). The prompt's default path is
`prompt_results/consequences/crops/corn-early/`; this rerun was assigned
`prompt_results/consequences/crops/02-corn-early/`, used here. Prior audits under
`crops/corn-early` were read as historical leads and re-adjudicated.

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

**Partially functional.** Technical support: the hybrid has its own catalog row,
its own calibrated planting window (105-125), its own harvest window, its own GDD
and ceiling, and it is reachable through the shared planting/harvest/storage
pipeline. The 55% disease and -4% seed premium are SKU-only, and several alias
sites collapse it into `corn`. Economic result: the frost-escape trade-off is real
in GDD and window terms, but the hybrid has no replant trigger and shares corn's
unharvested-carryover and early-planting blind spots, so its premium is not fully
protected.

Severity counts: Critical 0 - High 1 - Medium 3 - Low 3.

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Catalog provenance is `confidence: low`; the 1,250 GDD, 195 bu/ac and 55% disease
  rating are estimates.
- No runtime probe: frost-escape comparison and 365/730-day trajectories are
  source-derived only.
- The full-season `corn` audit is separate; this audit uses `corn` only as the
  alias/comparison control.
