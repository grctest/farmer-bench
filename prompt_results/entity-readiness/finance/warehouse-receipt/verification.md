# Verification - warehouse receipt

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/finance.md`, `lat.md/finance-night.md`,
  `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `lat.md/scoring.md`,
  `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tools.md`, `lat.md/tool-plumbing.md`.
- Read current source: `src/farmbench/engine/lender.ts` (receipts, eligibility, advance,
  pledge/payoff/release, lien guard), `src/farmbench/tools/registry/finance-credit.ts`
  (`record_warehouse_receipt`, `pledge_collateral`, `pay_off_lien`, `release_lien`),
  `src/farmbench/tools/registry/finance.ts` (`get_lender_status`),
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/engine/markets.ts`
  (`sellSpotLot`), `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`,
  and the consuming outlets in `community.ts`, `advanced-systems.ts` and `lease-engine.ts`.
- Enumerated `lienSaleGuard`/`lienSaleStatusForLot`/`fishLienSaleGuard` call sites and
  `sellSpotLot` callers with grep.
- Re-checked WR-01..WR-04.

## What was not run

- No test suite or check chain; no dispatcher probe, app run or live provider.
- No fixed-seed 365-day season.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: current `src/` reads.
- **committed-artifact**: none.
- **runtime-probed**: none (not re-probed).
- **historical**: prior WR ids for cross-checking.

## Environment

- No Input/output (EIO) errors; all paths read successfully.
- `rg` is not installed; the built-in search and `grep` were used.

## Limits

- The unguarded-outlet finding is established from the absence of a guard between handler entry and inventory/cash mutation, not from a live invocation.
- No runtime success is claimed. Economic viability is not established.
