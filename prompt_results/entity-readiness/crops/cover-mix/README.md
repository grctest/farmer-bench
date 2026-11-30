# Cover crop mix (`cover_mix`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The service credit, N/biomass effects and termination are live; the grazing seam is domain-gated behind livestock and the service-credit watermark is field-year-scoped, with two Low doc/scope drifts.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Ecological service path wired; no-herd grazing unreachable and dedupe watermark narrow. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| CM-01 | Medium | Open (stage 5) | Grazing seam is domain-gated behind livestock for a no-herd persona |
| CM-03 | Medium | Open (stage 5) | Service-credit watermark is field-year, not a general once-per-crop guard |
| CM-02 | Low | Open (stage 2,6) | Soil-temperature gate is 4 C while the GDD base is 0 C |
| CM-04 | Low | Open (stage 10) | Unsellable cover_mix is still listed on two market channels |
| Service-credit cash/NAV producers | — | **Resolved since prior audit** | Credit had no ledger/NAV consumer — closed by `engine/crop-operations.ts:1146-1178 / engine/scoring.ts`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-and-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-residue.md`, `stage-12-unsellable-and-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
