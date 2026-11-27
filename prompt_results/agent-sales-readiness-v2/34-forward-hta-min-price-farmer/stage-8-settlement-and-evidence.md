# Stage 8 — Settlement and evidence

**Status: real cash/receivable effects; no four-variant reference case.**

Settlement receipts carry `grossBu`, `deliveredBu`, `moistureRejectedBu`, `shrinkBu`, `grossCents`, `dryingFeeCents`, `penaltyCents` and `netCents` via `forwardSettlementReceipt` (`src/farmbench/engine/marketing-contracts.ts:115-125,1352-1362`), persisted on the contract at `:1336-1363`. Test-weight/quality adjustments produce real cash differences through `sellSpotLot` (`:1146-1157`), and shortfall buybacks debit cash (`:1218-1242`).

`docs/reference/scripted-year-baseline.json` has spot and elevator scenarios (`pulse_grain_sale` at `:47`, `grade_moisture_settlement` at `:126`) but no forward-contract scenario; `futures_options_settlement` (`:95`) is a futures case, not a four-variant forward case.

**Finding (medium, source-verified):** no committed seed-1 case signs one of each variant, prices an HTA, delivers conforming and moisture-failing grain, and asserts the resulting cash/receivable/shortfall. Fix: add a `forward_variants_settlement` seed-1 mechanic scenario that calls `sign_marketing_contract` four times, `price_hta`, then advances to Night and asserts each contract's `status`, `settlementCents`, `receivableCents` and `penaltyCents`.

**Probe note:** no fixed-seed dispatcher probe was completed in this audit; no runtime cash figure is claimed.

Live-caller chain: `sign_marketing_contract` (`markets.ts:454`) → `signForwardContract` (`marketing-contracts.ts:398`) → Night settlement (`:754`, `market-system.ts:322`) → `sellSpotLot` (`:1146`) → receipt (`:1352`). Source-verified, not runtime-probed.
