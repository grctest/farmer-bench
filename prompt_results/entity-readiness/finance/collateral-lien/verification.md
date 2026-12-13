# Verification - collateral and lien release

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/finance.md`, `lat.md/finance-night.md`,
  `lat.md/information-programs.md`, `lat.md/events-markets.md`, `lat.md/scoring.md`,
  `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tools.md`, `lat.md/tool-plumbing.md`.
- Read current source: `src/farmbench/engine/lender.ts` (constants, collateral eligibility,
  warehouse receipts, pledge/payoff/release markers, the lien guard, covenant inputs/check,
  rollover, guarantee pricing, readout extras); `src/farmbench/tools/registry/finance-credit.ts`
  (`pledge_collateral`, `release_lien`, `pay_off_lien`, `record_warehouse_receipt`, the
  `record_*` aliases); `src/farmbench/tools/registry/finance.ts` (`get_lender_status`);
  `src/farmbench/tools/registry.ts`, `registry-types.ts`, `input-schema-fallbacks.ts`,
  `registry/schema-extras.ts`; `src/farmbench/engine/credit.ts` (covenant markers);
  `src/farmbench/engine/markets.ts` (`sellSpotLot`); `src/farmbench/engine/community.ts`
  (`neighbourSaleBlock`); `src/farmbench/engine/finance/lending-night.ts`;
  `src/farmbench/engine/scoring.ts`; `src/farmbench/engine/buyer-standing.ts`;
  `src/farmbench/engine/reputation.ts`; `src/farmbench/engine/state/invariants.ts`.
- Enumerated every `lienSaleGuard`/`lienSaleStatusForLot`/`fishLienSaleGuard` call site and
  every `sellSpotLot` caller with grep.
- Re-checked LIEN-01..04 against current code.

## What was not run

- No test suite or check chain (`bun test`, `vitest`, `check-all`, `lat check`).
- No dispatcher probe, app run or live model provider.
- No fixed-seed 365-day season.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: current `src/` reads (all findings and stage claims).
- **committed-artifact**: none used.
- **runtime-probed**: none (not re-probed).
- **historical**: prior LIEN-01..04 ids for cross-checking.

## Environment

- No Input/output (EIO) errors; all paths read successfully.
- `rg` is not installed; the built-in search and `grep` were used.

## Limits

- The bypass finding (LIEN-05) is established by the absence of a guard call on the path between the handler entry and the inventory/cash mutation, not by a live invocation.
- No runtime success is claimed. Economic viability is not established.
