# Corn-to-soybean rotation seam — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The continuous-corn penalty and once-per-crop-year history dedupe now have live harvest callers (CS-01/CS-03 resolved). Only the absolute-vs-relative legume establishment bonus question remains.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Penalty, N debit/credit and dedupe are live; rotation acceptance gives penalty relief, not an absolute >1 bonus. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| CS-02 | Medium | Open (stage 3) | Rotation acceptance gives penalty relief only, no absolute legume bonus |
| CS-01 | — | **Resolved since prior audit** | Continuous-corn penalty had no live harvest caller — closed by `engine/crop-completion-harvest.ts:555-560`. |
| CS-03 | — | **Resolved since prior audit** | Once-per-crop-year history dedupe helper had no caller — closed by `engine/crop-completion.ts:1376`. |
| History write / nutrient hand-off | — | **Resolved since prior audit** | Cross-year carry-over verified — closed by `engine/field-history.ts:17-29,65-89 / engine/crop-completion-harvest.ts:561-577`. |

## Stage index

`stage-01-history-write.md`, `stage-02-continuous-corn-penalty.md`, `stage-03-rotation-acceptance.md`, `stage-04-nutrient-hand-off.md`, `stage-05-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
