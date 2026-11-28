# Stage 8 — Settlement and evidence

Design intent: a fixed-seed year must show contract value landing in cash/receivables/NAV.

**Status: real cash/receivable effects; no four-variant reference case. (source-verified + committed-artifact)**

Settlement receipts carry `grossBu`, `deliveredBu`, `moistureRejectedBu`, `shrinkBu`, `grossCents`, `dryingFeeCents`, `penaltyCents` and `netCents` via `forwardSettlementReceipt` (`engine/marketing-contracts.ts:113-125,1352-1362`), persisted on the contract (`:1336-1363`); quality adjustments change cash through `sellSpotLot` (`:1146-1157`) and shortfall buybacks debit cash (`:1218-1242`).

`docs/reference/scripted-year-baseline.json` has 12 mechanic scenarios including `pulse_grain_sale`, `grade_moisture_settlement` and `futures_options_settlement` (a futures case) but no four-variant forward scenario; the per-lens `34-forward-hta-min-price-farmer` counterfactual records only a cash delta.

**Finding (medium, source-verified):** no committed seed-1 case signs one of each variant, prices an HTA, delivers conforming and moisture-failing grain, and asserts cash/receivable/shortfall. Fix: add `forward_variants_settlement` at seed 1 calling `sign_marketing_contract` for each variant, `price_hta`, advancing to Night and asserting each contract's `status`, `settlementCents`, `receivableCents` and `penaltyCents`.

**Probe note:** no dispatcher run was executed; no runtime cash figure is claimed.

Live chain: `sign_marketing_contract` (`markets.ts:454`) → `signForwardContract` (`marketing-contracts.ts:398`) → Night settlement (`:754`, `market-system.ts:322`) → `sellSpotLot` (`:1146`) → receipt (`:1352`).
