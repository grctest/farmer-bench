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

## Enhancement pass

Re-verified every LIEN finding against the current tree. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; **runtime not re-probed** (no bun test, harness, provider or lat CLI was run).

- LIEN-A1 confirmed: `engine/lender.ts:824` returns `pay_off_lien`; `observe-alerts.ts:3281` maps the code to `release_lien`; `finance-credit.ts:889-898` refuses release with `PAYOFF_REQUIRED`.
- LIEN-A2 corrected: caller `rating`/`guaranteePct`/`baseRateBps` feed `lenderReadoutExtras` (`finance.ts:1355-1364`) and surface as top-level `rating`, `standingBand`, `guarantee` (`:1422-1424`, `:1462-1464`); caller `tierCapCents`/`day` surface in `lineLimit`, `rollover`, `reviewWindowOpen`. Top-level `rateBps` (`:1474-1478`) is persisted-derived. Severity unchanged.
- LIEN-L1 confirmed: no `record_collateral_pledge`/`record_lien_release` keys in `tools/input-schema-fallbacks.ts`.
- LIEN-L2 confirmed: 17 direct `lienSaleGuard(` sites plus `fishLienSaleGuard` at `crop-animal-expansion.ts:674`.
- NEW-01 (High): a pledge marker is permanent and payoff/release artifacts are not cleared on re-pledge (`lender.ts:631-651`, `:692-706`, `:766-784`, `:815-825`), so a released id can be re-pledged and sold without a new payoff.

Not settled from source: whether any production flow actually re-pledges a previously released id (the defect is in the marker lifecycle, not in a caller); the seed-42 365-day run and profitability (not run).

Queries used: `lienSaleGuard\(|fishLienSaleGuard\(`; `SALE_REQUIRES_LIEN_RELEASE`; `record_collateral_pledge|record_lien_release`; direct reads of `engine/lender.ts`, `tools/registry/finance-credit.ts`, `tools/registry/finance.ts`, `engine/observe-alerts.ts`.

Evidence-class summary: source-verified 5 dispositions (3 confirmed, 1 corrected, 1 new); committed-artifact 0; runtime-probed 0; historical 0.
