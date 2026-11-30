# Cut flowers (`cut_flowers`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The crop, catalog row, four-cut counter and cooler asset are live; only the immediately-after-cut hard cooling gate is missing. The prior cut-counter observation gap (CF-04) is now published by `get_field_status`.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Crop identity, per-cut GDD, bunch grading and cold-chain handling are live; no hard cooling rejection at cutting, and one prompt symbol-table drift. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| CF-01 | Medium | Open (stage 9) | Cooler asset exists but no hard cooling gate immediately at cutting |
| CF-03 | Low | Open (stage 9) | Prompt expects a dedicated flower-cut operation; source uses generic harvest |
| CF-02 | — | **Resolved since prior audit** | Prompt absence premise for `cut_flowers` — closed by `catalog/schemas.ts#CROP_IDS / engine/crop-completion.ts#applyFlowerHarvestCompletion:1218`. |
| CF-04 | — | **Resolved since prior audit** | Cut counter not published in `get_field_status` — closed by `tools/registry/observability.ts:647-663`. |
| Old CF-01 | — | **Resolved since prior audit** | No cooler asset / capacity gate — closed by `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS / #flowerCoolerCapacityGate:379`. |

## Stage index

`stage-01-identity-catalog-discovery.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-gdd-flowering.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-monitoring-four-cut-stand.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-bunch-grading.md`, `stage-10-sale-economics-by-grade.md`, `stage-11-cold-chain-decay-price.md`, `stage-12-unsellable-and-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
