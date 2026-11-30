# Alfalfa (`alfalfa`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). Per-cut stand, age decay, forage grading and rain/cure effects are live; the published rates remain stale (12%/yr decay vs 8%, 15,000c/t catalog vs 20,000c/t) and the wet-bale hard gate lives only in the optional forage seam.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Forage loop wired; magnitude drift and secondary-path-only wet-bale gate remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| AF-01 | Medium | Open (stage 9) | Stand-age decay is 12%/year in source but 8%/year in the prompt |
| AF-02 | Medium | Open (stage 10) | Base price is 15,000c/t in catalog but 20,000c/t in the prompt |
| AF-03 | Low | Open (stage 6) | Published day-250 deadline is non-RMA, not an insurance deadline |
| AF-04 | Medium | Open (stage 9) | Wet-bale hard rejection exists only in the optional forage seam |
| Shared remediation | — | **Resolved since prior audit** | Caller-controlled pricing / work orders / mulch — closed by `engine/market-sale-paths.ts#settledLotPriceCents:206`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-and-quality-grading.md`, `stage-10-sale-economics-by-quality-grade.md`, `stage-11-storage-and-spoilage.md`, `stage-12-unsellable-and-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
