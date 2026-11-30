# Sugar beet (`sugar_beet`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The coop/price seam is partly repaired: `settledLotPriceCents` now has a state-derived uplift branch, but the coop settlement call still omits `stateDerivedValueFactor`, so a persisted value factor above 1 cannot lift cash.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Coop storage/grade/settlement wired; value-factor upside still capped at the graded coop quote. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| SB-01 | High | Open (stage 10) | Value-factor upside still cannot lift cash at the coop outlet |
| SB-02 | Low | Open (stage 11) | Prompt cites private storability symbols; public wrapper exists |
| SB-03 | Low | Open (stage 11) | Silent 14-day clamp when a root holding profile is missing |
| SB-04 | Low | Open (stage 6) | Published day-130 deadline is non-RMA, not insurance |
| Shared remediation | — | **Resolved since prior audit** | Caller-controlled pricing / work orders / mulch / grain profile — closed by `engine/market-sale-paths.ts#settledLotPriceCents:206`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-and-quality-grading.md`, `stage-10-sale-economics-by-quality-grade.md`, `stage-11-storage-and-spoilage.md`, `stage-12-unsellable-and-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
