# Ornamental sunflower (`sunflower_flowers`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The distinct ornamental crop, three-cut GDD, Sclerotinia and pollination seams are live; only the at-cut hard cooling gate and the dried-flower alias scope remain. The cut-counter observation gap (OS-04) is now published.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Ornamental identity, cut cycle and graded bunch sale are live; at-cut cooling gate and processing-scope drift remain. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| OS-01 | Medium | Open (stage 9) | Cooler exists but no hard cooling gate at stem cut |
| OS-03 | Low | Open (stage 12) | Per-bunch dried-flower aliases exceed the stated no-processing scope |
| OS-02 | — | **Resolved since prior audit** | Prompt absence premise for `sunflower_flowers` — closed by `catalog/schemas.ts#CROP_IDS / catalog/data/crops/sunflower_flowers.json`. |
| OS-04 | — | **Resolved since prior audit** | Cut counter not published in `get_field_status` — closed by `tools/registry/observability.ts:647-663`. |
| Old OS-01 | — | **Resolved since prior audit** | No cooler asset / capacity gate — closed by `engine/infrastructure-assets.ts#flowerCoolerCapacityGate:379`. |

## Stage index

`stage-01-identity-distinct-from-oilseed.md`, `stage-02-site-and-soil.md`, `stage-03-nutrition.md`, `stage-04-weather-pollination-bloom.md`, `stage-05-management-practices.md`, `stage-06-planting-calendar.md`, `stage-07-growth-and-monitoring.md`, `stage-08-harvest-timing.md`, `stage-09-harvest-execution-and-grading.md`, `stage-10-sale-economics-by-grade.md`, `stage-11-cold-chain-and-decay.md`, `stage-12-unsellable-and-failed-output.md`, `stage-13-profit-invariants-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
