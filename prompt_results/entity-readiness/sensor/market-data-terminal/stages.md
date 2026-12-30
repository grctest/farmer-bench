# Stages

## Scope

See `prompts/plan-prompt/sensor-05-market-data-terminal.md`. One section-3 stage per document:

| # | Stage | Document | Status |
|---|---|---|---|
| 1 | Catalog identity and acquisition | [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md) | functional (catalog-parity caveat F1) |
| 2 | Farm-wide install | [stage-2-farm-wide-install.md](stage-2-farm-wide-install.md) | functional (latent helper edge F2) |
| 3 | Noise reduction authority | [stage-3-noise-reduction-authority.md](stage-3-noise-reduction-authority.md) | partial (F6) |
| 4 | Decision reach | [stage-4-decision-reach.md](stage-4-decision-reach.md) | functional for price-led spot sales (F6) |
| 5 | Settlement and recurrence | [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md) | functional (latent helper F3) |

## Verification

Static source verification for the whole prompt is recorded in [verification.md](verification.md). Findings and fixes are in [findings-and-fixes.md](findings-and-fixes.md). The runtime path for every stage was not re-probed in this pass.

## Status

- Evidence class: `source-verified` (plus `committed-artifact` for cited tests)
- Runtime probe: not performed
- Fixed probe parameters recorded in [README.md](README.md)
- Overall verdict: **Partially functional**

