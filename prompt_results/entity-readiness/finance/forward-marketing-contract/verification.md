# Verification - forward marketing contract

Date: 2026-12-13. Workspace: `/workspace/farmer-bench`. Source-only audit.

## What was done

- Read the design map: `lat.md/finance.md`, `lat.md/finance-night.md`,
  `lat.md/information-programs.md`, `lat.md/events-markets.md`, `lat.md/scoring.md`,
  `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tools.md`, `lat.md/tool-plumbing.md`.
- Read current source: `src/farmbench/engine/markets.ts` (`ForwardMarketingContract`,
  `contractPricingType`, `sellSpotLot`), `src/farmbench/engine/marketing-contracts.ts`
  (sign, settle, HTA pricing, roll/cancel economics, force majeure, buyer default),
  `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/timing-curves.ts`,
  `src/farmbench/engine/specialty-contracts.ts`, `src/farmbench/engine/buyer-standing.ts`,
  `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/info-state.ts`,
  `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe-views.ts`,
  `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/scoring.ts`,
  `src/farmbench/engine/ledger.ts`, and the registry entries in
  `src/farmbench/tools/registry/{markets,quotes,advanced-systems,market-channels,finance}.ts`.
- Re-checked the prompt's caveats: FWD-01 and FWD-02 are resolved in current code; FWD-03 is
  not re-reported; FWD-04 is a stale attribution, not a defect.

## What was not run

- No test suite or check chain (`bun test`, `vitest`, `check-all`, `lat check`).
- No dispatcher probe, app run or live model provider.
- No fixed-seed 365-day season; there is no runtime evidence in this audit.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence classes used

- **source-verified**: read directly from current `src/` (all findings and stage claims).
- **committed-artifact**: none used; no forward-specific artifact in `docs/reference`.
- **runtime-probed**: none (not re-probed).
- **historical**: prior audit ids FWD-01..04, used only for cross-checking.

## Environment

- No Input/output (EIO) errors were encountered; every path read succeeded.
- `rg` is not installed; the built-in search and `grep` were used instead.

## Limits

- Source-derived reasoning can prove an impossibility or a dead branch (for example, no
  writer of a marker), but cannot prove a dispatcher path succeeds. No runtime success is
  claimed.
- FWD-05 is established from the absence of a writer across `src/`, not from a live run.
- Economic viability is not established: no run, no forward-specific baseline, and generic
  reference profitability would not establish entity profitability.
