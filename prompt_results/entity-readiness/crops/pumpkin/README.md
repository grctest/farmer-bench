# Pumpkins (`pumpkin`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). Contract gating remains a priced fallback rather than a hard sale prerequisite; the 12 C soil gate, `strong` pollination flag and probe-only chilling curve are drift/Low items.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Produce profile, hand harvest and graded sale wired; contract semantics are fallback, not fail-closed. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-PUMP-02 | High | Open (stage 10) | `CONTRACT_GATED_CROPS` is a price fallback, not a hard sale prerequisite |
| F-PUMP-01 | Medium | Open (stage 2,6) | Soil-temperature gate is 12 C, not the prompt/design 10 C |
| F-PUMP-03 | Low | Open (stage 7) | Pollination effect is catalog `strong`, not `fs25_boosted` |
| F-PUMP-04 | Low | Open (stage 9) | No runtime proof of hand-harvest labour binding or chilling regrade |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
