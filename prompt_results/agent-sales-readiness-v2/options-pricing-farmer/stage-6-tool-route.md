# Stage 6 — Tool route — options-pricing farmer

**Status: WORKS — both actions mutate real state and post cash.**

## What works
- `open_option` (`tools/registry/advanced-systems.ts:673-...`) resolves the contract from the catalog, derives `underlyingPriceCents` from `marketPrice`, builds the position with `openOptionPosition`, computes the premium with standing, refuses when cash is short, and posts premium/margin ledger entries. (**source-verified**)
- `settle_option` (`:860-995`) resolves the position, derives underlying price from `marketPrice`, chooses exercise from moneyness, applies `optionSettlementCashFlowCents`, posts realized cash and margin release, and reports `ignoredArgs`. (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`. (**source-verified**)

## Broken / missing
- No wiring defect. The schema allowlist still exposes `underlyingPriceCents` even though handlers override it (stage 7). (**source-verified**)

## Fix
- Keep the routes; remove the stale allowlist entries (stage 7) to avoid wasted calls.

## Evidence
- `tools/registry/advanced-systems.ts#openOptionTool`, `#settleOptionTool`; `tools/registry.ts` registration; `engine/options.ts#openOptionPosition`, `#settleOptionPosition`.
