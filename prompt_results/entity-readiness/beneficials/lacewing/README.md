# Green lacewing (`lacewing`) — agentic readiness (renewed 2026-11-30)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Renewed source-first analysis against the current `src/` tree (2026-11-30). The release, cap, floor, provenance, duplicate guard and scouting view are source-live. One seam remains: lot selection is wired but no `beneficial:` catalog product exists, so the soybean_aphid/corn_rootworm release stays on the cash-only path.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Release/cap/floor/provenance/duplicate/scouting mechanics are live; no purchasable `beneficial:` lot means the soybean_aphid/corn_rootworm release cannot consume inventory. |
| Economic viability | Not verifiable | No fixed-seed 365-day entity-season P&L was run; profitability cannot be inferred from a scripted reference or one seed. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| BEN-02 | Medium | Open (stage 1,2) | Lot selection is wired but no `beneficial:` catalog product exists (cash-only release) |
| BEN-03 | — | **Resolved since prior audit** | `MIN_SUPPRESSION` was module-private — closed by `engine/beneficials.ts#MIN_SUPPRESSION:66`. |
| BEN-04 | — | **Resolved since prior audit** | `scout_field` omitted active releases — closed by `tools/registry/field-work.ts:767`. |
| BEN-07 | — | **Resolved since prior audit** | Provenance never exposed — closed by `tools/registry/field-work.ts#release_beneficials:1499`. |
| BEN-09/BEN-10 | — | **Resolved since prior audit** | Missing release id / duplicate charged again — closed by `tools/registry/field-work.ts#release_beneficials:1458-1477`. |
| Dead settlement path | — | **Resolved since prior audit** | Stale `beneficialFieldFactor`-only / dead-settlement claim — closed by `engine/agronomy.ts#fieldPestSuppression:509 → #cropRelevantBeneficialSuppression:521`. |

## Stage index

`stage-01-identity-and-profile.md`, `stage-02-release-action-and-cost.md`, `stage-03-suppression-math-and-live-seam.md`, `stage-04-pest-interaction.md`, `stage-05-expiry-and-repeatability.md`, `stage-06-observation-and-alerts.md`, `stage-07-failure-modes-and-recovery.md`, `stage-08-profit-invariants-and-repeatability.md`

See `findings-and-fixes.md` and `verification.md` for the full source-verified trace.
