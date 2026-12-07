# Option position — verification

## Fixed setup
- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**. Runtime **not re-probed**.

## Verified (source-verified)
- `open_option` resolves the contract from the catalog, validates side, strike (contract min/max via `optionCatalogPremiumCentsPerUnit`), positive integer quantity, valid dates and expiry ordering (`advanced-systems.ts:713-780`, `options.ts:49-58,202-234,537-557`).
- Premium is intrinsic + sqrt-time value, floored by the catalog percentage, times the standing factor (`options.ts:87-162`).
- `open_option` accepts caller `expiresYearIndex`/`expiresDay` and computes `daysRemaining` from them (`advanced-systems.ts:735-745`).
- Short premium is credited to cash at open (`advanced-systems.ts:813-840`); expired shorts post no premium reversal (`options.ts:431-443,486-490`).
- Settlement at expiry uses the engine close; caller mark and exercise are ignored (`advanced-systems.ts:924-939`).
- `optionSettlementCashFlowCents` avoids reposting premium/margin (`options.ts:473-498`).
- Night auto-settlement and short margin calls run (`financial-lifecycle.ts:77-180`, `market-system.ts:1864,1897`).
- Fractional quantity returns `VALIDATION_ERROR` (prompt OP-03 not reproduced): `options.ts:553-557`, `advanced-systems.ts:774-779`.

## Not verified
- Whether `close_position` handles option ids in current source.
- Runtime behaviour of the OP-F1 exploit on a real dispatcher (not authorized).
- Seed-42 option economics and second-year persistence.
- `availableToolsForState` gating.

## Queries / reads used
- `grep "export (function|const) (openOptionPosition|optionPremiumCentsPerUnit|shouldExerciseOption|settleOptionPosition|optionSettlementCashFlowCents|standingPriceFactor)"`
- `grep "optionSettlementCashFlowCents|settleOptionPosition|shouldExerciseOption"`
- Reads of `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/events-markets.md`, `engine/options.ts`, `engine/financial-lifecycle.ts`, `tools/registry/advanced-systems.ts`.

## Evidence-class summary
- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied upon.
