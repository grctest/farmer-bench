# Collateral and lien - verification

## Evidence setup

- Seed: **42**; Ruleset: **current**; Opening scenario: **standard diversified farm**; Horizon: **365 days**.
- Runtime: **not re-probed**. No dispatcher probe authorized; no test runner, provider or lat CLI was run.

## Verified in source

- Covenant names, thresholds, check day, cure window: `engine/lender.ts:76-100`.
- Lien guard and sale decision: `engine/lender.ts:815-867`.
- Marker prefixes and idempotent pledge/release: `engine/lender.ts:564-573`, `:631-706`, `:783-791`.
- Warehouse receipt gate: `engine/lender.ts:156-170`; `tools/registry/finance-credit.ts:774-794`.
- Pledge/release tools and payoff gate: `finance-credit.ts:747-899`.
- Alias tools: `finance-credit.ts:1336-1359`.
- Lender readout and whatIf: `tools/registry/finance.ts:1261-1434`.
- Covenant deadline: `finance.ts:240`; `engine/observe-alerts.ts:976`.
- Guarantee pricing: `engine/lender.ts:1182-1233`; live caller `finance-credit.ts:399`.
- Sale sites: `rg 'lienSaleGuard\('` -> 17 direct + fish wrapper.

## Not verified

- Exhaustiveness of guarded sale outlets (grep cannot prove a non-caller).
- Seed-42 365-day run, terminal state and profitability (not run).
- Whether the `whatIf` fields are consumed elsewhere as if recorded (downstream consumer search incomplete).

## Queries used

`rg`: `lienSaleGuard\(|fishLienSaleGuard\(`; `LENDER_COVENANTS|COVENANT_THRESHOLDS|COVENANT_CHECK_DAY|GUARANTEE_FEE_BPS|hasWarehouseReceipt|warehouseReceiptKey`; `record_collateral_pledge|record_lien_release`; `rateBps|LenderReadoutExtras|guaranteePct`.

## Evidence-class summary

| Class | Notes |
|---|---|
| source-verified | all technical claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt LIEN-01..04 used as leads; LIEN-01 confirmed resolved, LIEN-02 and LIEN-04 re-confirmed, LIEN-03 enumeration updated |

## Verdict

**Partially functional.** Technical support partial; economics not established.
