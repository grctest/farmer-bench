# Stages

## Scope

See `prompts/plan-prompt/sensor-05-market-data-terminal.md`. One section-3 stage per document:

| # | Stage | Document | Status |
|---|---|---|---|
| 1 | Catalog identity and acquisition | [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md) | functional — F1/F5 implemented and regression-tested |
| 2 | Farm-wide install | [stage-2-farm-wide-install.md](stage-2-farm-wide-install.md) | functional — F2 implemented and regression-tested |
| 3 | Noise reduction authority | [stage-3-noise-reduction-authority.md](stage-3-noise-reduction-authority.md) | functional — F6 implemented and regression-tested |
| 4 | Decision reach | [stage-4-decision-reach.md](stage-4-decision-reach.md) | functional — F6 implemented and regression-tested |
| 5 | Settlement and recurrence | [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md) | functional — F3/F4/F7 implemented and regression-tested |

## Verification

Implementation verification commands and results are recorded in [verification.md](verification.md) (see "Implementation verification (2026-01-02)"). Findings and fixes (including per-finding implementation status) are in [findings-and-fixes.md](findings-and-fixes.md). The original audit was source-only; the fixes are now exercised by `tests/unit/entity-readiness/sensor-market-data-terminal.test.ts`.

## Status

- Evidence class: `source-verified` (original audit) + regression tests (implementation)
- Runtime probe: not performed (a 365-day dispatcher probe was not run)
- Fixed probe parameters recorded in [README.md](README.md)
- Overall verdict: **Fully functional (after implementation)**

