# Potatoes (`potato`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). Contract gating remains a priced fallback, cure bands disagree, and the `fs25_boosted` pollination flag is a hidden multiplier for a tuber crop; the scoped-machine/plow paths are live.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Cure/storability/graded sale wired; contract semantics, cure-band drift and pollination visibility remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-POT-01 | High | Open (stage 10) | `CONTRACT_GATED_CROPS` is a price fallback, not a hard prerequisite |
| F-POT-02 | Medium | Open (stage 11) | Cure temperature bands disagree across catalog, prompt and code |
| F-POT-03 | Medium | Open (stage 7) | `fs25_boosted` pollination is a hidden multiplier for a tuber crop |
| F-POT-04 | Low | Open (stage 5,9) | Scoped-machine and mandatory-plow gates not runtime-probed |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
