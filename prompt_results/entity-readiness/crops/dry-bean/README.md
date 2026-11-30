# Dry beans (`dry_bean`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The 35 C drying-air ceiling and advisory stress helper are resolved; no food-grade specialty programme, a Ky stage-label mismatch and a probe-only storage item remain.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Drying/heat-damage and Sclerotinia memory live; specialty programme absent and Ky label drift. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-BEAN-03 | Medium | Open (stage 10) | No specialty programme entry despite contract-gated membership |
| F-BEAN-02 | Low | Open (stage 4,7) | Sclerotinia memory live but Ky stage key does not match catalog peak |
| F-BEAN-04 | Low | Open (stage 11) | Storage-sensitive branch and 18% gate not runtime-probed |
| F-BEAN-01 | — | **Resolved since prior audit** | Advertised 35 C drying-air ceiling had no live enforcement — closed by `engine/drying.ts#MAX_DRYING_AIR_TEMP_C:1030 / #heatDamageShare:1053 / #dryingHeatDamageApplies:1082`. |
| Advisory legacy stress helper | — | **Resolved since prior audit** | Legacy helper assumed authoritative — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-and-climate.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-grading.md`, `stage-10-sale-economics.md`, `stage-11-storage-spoilage-price.md`, `stage-12-unsellable-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
