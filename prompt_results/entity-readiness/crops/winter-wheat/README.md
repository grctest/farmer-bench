# Winter wheat (`winter_wheat`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Not functional**. Technical support: **Not functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). Critical: the catalog harvest window carries `year_offset:1`, placing harvest at run days ~551-566, unreachable in a 365-day horizon. The low-confidence provenance gap also remains.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Not functional | Verified fall-planted crop cannot reach its own harvest window in the standard horizon; `year_offset:1` requires a 730-day horizon. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| WW-01 | Critical | Open (stage 8,13) | Harvest window is unreachable in a 365-day horizon |
| WW-04 | Low | Open (stage 1) | Published magnitudes carry `confidence: low` provenance |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |
| Winter wheat vernalization authority | — | **Resolved since prior audit** | Stage authority symbol drift — closed by `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS:134 / #stageForStandGdd:563`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-quality.md`, `stage-10-sale-economics-grades.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
