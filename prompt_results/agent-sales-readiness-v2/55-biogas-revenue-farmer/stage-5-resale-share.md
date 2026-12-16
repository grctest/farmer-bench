# Stage 5 - Resale share

- Status: **works at retirement; bypassable through the structure sale**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#DIVERSIFIED_RESALE_SHARE` (266), `#diversifiedDisposalProceedsCents` (424), `#retireDiversifiedEnterprise` (1350), `src/farmbench/tools/registry/structures.ts#structureInUse` (55).

## What works

- The digester structure is created with `resaleValueCents = capital × 0.6` (`:1176`), and `retire_enterprise target: 'digester'` realizes that resale into cash (`diversifiedDisposalProceedsCents`), discharges the decommission payable once, and removes the digester and structure together.
- `digesterNavDeltaCents` prices the same resale and decommission shares the build posts, so the advertised delta matches the books (`:1032-1039`).

## What is broken

As with energy sites, `structureInUse` has no branch for digester ids: `sell_structure` can sell the digester's structure for 60% of capital while `settle_biogas_revenue` keeps paying the flat annual revenue and the decommission payable remains. That is a double realization of the same asset.

## Fix

Refuse `sell_structure` on a structure id present in `diversified.digesters`, with `enablingTool: 'retire_enterprise'`.
