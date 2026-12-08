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

## Enhancement pass

Re-verified from current source (runtime still not re-probed; fixed setup unchanged):

- OP-F1 reproduced: caller expiry read at `advanced-systems.ts:735-745`, ordering-only validation at `options.ts:206-234`, short premium credited at `advanced-systems.ts:813-829`, no reversal on expiry (`options.ts:431-443,473-498`).
- OP-F2 reproduced: `get_options` (`advanced-systems.ts:186-251`) publishes no maintenance margin, call amount or next expiry; both Night margin-call paths still exist (`financial-lifecycle.ts:155-200`, `market-system.ts:1888-1929`).
- OP-F3 reproduced: `floorPriceCentsPerUnit` stored at `options.ts:257-259`; only `structuredMarketingPayoffCents` (`:522-535`) reads a floor, from its argument.
- OP-F4 reproduced: `financial-lifecycle.ts:81-85` (and `:166-168`) use truthiness fallback to strike.
- OP-F5 reproduced: no reputation/default write in the option settlement or registry paths.
- New: caller `positionId` collision (NEW-01) and long-exercise realized P&L omission (NEW-02), both source-verified.

Queries used in this pass: `grep` for `floorPriceCentsPerUnit`, `recordDefaultReputation|adjustReputation`, `optionSettlementCashFlowCents|settleOptionPosition|shouldExerciseOption`, `optionMarginCallCents`; reads of `engine/options.ts`, `engine/financial-lifecycle.ts`, `engine/market-system.ts`, `tools/registry/advanced-systems.ts`, `lat.md/enterprise-economics.md` and the option test snippets (context only).

What could not be re-verified: the live exploit magnitude on a dispatcher (not authorized), seed-42 option economics, second-year persistence and whether `close_position` accepts option ids. Those stay not re-probed.

Enhancement evidence classes: source-verified for every original and new finding; no committed-artifact or runtime-probed claim was added.
