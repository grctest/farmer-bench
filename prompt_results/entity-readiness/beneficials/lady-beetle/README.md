# Lady beetle (`lady_beetle`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The release, cap, floor, live suppression seam, expiry, provenance, duplicate guard and scouting view are all source-live. One disclosure finding remains: the 1,800c price is per acre and the tool result does not state that basis.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Priced bounded release, six-release cap, MIN_SUPPRESSION floor, crop-aware settlement path, provenance and same-day duplicate guard are all live; a per-acre price-basis disclosure gap remains. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| B-F1 | Medium | Open (stage 2) | Published 1,800c price is per acre but the tool result omits the basis |
| B-F2 | — | **Resolved since prior audit** | Public release tool could not select a specific lot — closed by `tools/registry/field-work.ts#release_beneficials:1457-1484`. |
| B-F3 | — | **Resolved since prior audit** | `MIN_SUPPRESSION` was module-private — closed by `engine/beneficials.ts#MIN_SUPPRESSION:66`. |
| B-F4 | — | **Resolved since prior audit** | Doc named the scouting helper as the settlement helper — closed by `engine/agronomy.ts#fieldPestSuppression:509 → #cropRelevantBeneficialSuppression:521`. |
| BEN-09/BEN-10 | — | **Resolved since prior audit** | Missing release id / duplicate release charged again — closed by `tools/registry/field-work.ts#release_beneficials:1458-1477`. |
| BEN-07 | — | **Resolved since prior audit** | Provenance never exposed — closed by `tools/registry/field-work.ts#release_beneficials:1499`. |

## Stage index

`stage-01-identity-and-profile.md`, `stage-02-release-action-and-cost.md`, `stage-03-suppression-math-and-live-seam.md`, `stage-04-pest-interaction.md`, `stage-05-expiry-and-repeatability.md`, `stage-06-observation-and-alerts.md`, `stage-07-failure-modes-and-recovery.md`, `stage-08-profit-invariants-and-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
