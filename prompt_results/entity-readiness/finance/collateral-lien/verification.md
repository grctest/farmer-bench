# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

**Runtime status:** no fixed-seed dispatcher probe, no `bun test`, no full check chain, no live model provider. All claims in this report are `source-verified`; none is `runtime-probed`. The recorded harness scenario (for reproduction by a future authorized probe) is seed `collateral-lien-audit-2026`, ruleset `realism_v1`, opening `buildStartingState(default catalog)` year 0 day 1, horizon 365 days (with a year-1 repeat).

## Method

- Read the required `lat.md/` design docs (`finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`, `enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`).
- Re-derived the path `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants`.
- Used `rg` over `src/farmbench` for symbols and call sites; used a read-only `bun -e` import of `TOOL_REGISTRY` and `TOOL_ARG_ALIASES` to inspect generated provider schemas without executing any tool or tick.
- Evidence classes: `source-verified` for every claim below; `committed-artifact` / `historical` only where a prior report is named; `runtime-probed` is unused.

## Source symbol anchors

Occurrence counts are `rg -n "\b<symbol>\b" src/farmbench --glob '!*.test.ts'` on 2026-12-29.

| Anchor | File | Exported | Occurrences | Status |
|---|---|---|---|---|
| `lender.ts#LENDER_COVENANTS` | `src/farmbench/engine/lender.ts:86` | yes | 5 | present |
| `lender.ts#COVENANT_THRESHOLDS` | `:100` | yes | 12 | present |
| `lender.ts#COVENANT_CHECK_DAY` | `:108` | yes | 17 | present |
| `lender.ts#GUARANTEE_FEE_BPS` | `:1487` | yes | 2 | present |
| `lender.ts#lienSaleGuard` | `:912` | yes | 41 | present |
| `lender.ts#lienSaleStatusForLot` | `:961` | yes | 17 | present |
| `lender.ts#eligibleCollateralFromState` | `:258` | yes | 4 | present |
| `lender.ts#hasWarehouseReceipt` | `:172` | yes | 8 | present |
| `lender.ts#warehouseReceiptKey` | `:167` | yes | 5 | present |
| `lender.ts#recordWarehouseReceipt` | `:181` | yes | 3 | present |
| `lender.ts#recordCollateralPledge` | `:680` | yes | 5 | present |
| `lender.ts#recordLienRelease` | `:862` | yes | 3 | present |
| `lender.ts#lienSaleDecision` | `:924` | no (internal) | 3 | present |
| `lender.ts#checkLenderCovenants` | `:1177` | yes | 3 | present |
| `lender.ts#covenantRemedy` | `:580` | yes | 5 | present |
| `lender.ts#rolloverOperatingLine` | `:1381` | yes | 3 | present |
| `lender.ts#guaranteePricingCents` | `:1511` | yes | 4 | present |
| `lender.ts#lenderReadoutExtras` | `:1585` | yes | 3 | present |
| `credit.ts#COLLATERAL_ADVANCE_PCT` | `:973` | yes | 6 | present |
| `credit.ts#pledgedCollateralValueCents` | `:979` | yes | 4 | present |
| `credit.ts#pledgedCollateralHeadroomCents` | `:1009` | yes | 11 | present |
| `credit.ts#lenderStandingTermFactor` | `:919` | yes | 7 | present |
| `credit.ts#recordLoanDefaultConsequences` | `:684` | yes | 5 | present |
| `credit.ts#applyCreditRatingEvent` | `:654` | yes | 4 | present |
| `reputation.ts#COUNTERPARTY` | `:16` | yes | 127 | present |
| `reputation.ts#LENDER_REPUTATION_KEY` | `:74` | yes | 9 | present |
| `reputation.ts#reputationPriceMultiplier` | `:103` | yes | 16 | present |
| `reputation.ts#reputationTermsMultiplier` | `:109` | yes | 12 | present |
| `reputation.ts#reputationServiceFeeMultiplier` | `:119` | yes | 12 | present |
| `reputation.ts#recordDefaultReputation` | `:262` | yes | 5 | present |
| `finance-credit.ts#creditAliasInvoke` | `:105` | no (internal) | 3 | present |
| `finance-credit.ts#financeCreditToolEntries` | `:235` | yes | 4 | present |
| `finance-credit.ts#pay_off_lien` (handler) | `:1211` | n/a | 19 | present |
| `finance-credit.ts#pledge_collateral` (handler) | `:957` | n/a | 8 | present |
| `finance-credit.ts#release_lien` (handler) | `:1088` | n/a | 26 | present |
| `finance-credit.ts#record_collateral_pledge` | `:1723` | n/a | 3 | present |
| `finance-credit.ts#record_lien_release` | `:1735` | n/a | 3 | present |
| `finance.ts#get_lender_status` | `:1572` | n/a | 21 | present |
| `finance.ts#upcomingNamedDeadlines` | `:257` | no | 3 | present |
| `finance.ts#borrow_operating_line` | `:377` | n/a | n/a | present |
| `finance.ts#refinance_loan` | `:800` | n/a | n/a | present |
| `finance/lending-night.ts#operatingLineRateBps` | `:72` | yes | 1 | present |
| `finance/lending-night.ts#interestAccrualNight` | `:103` | yes | 1 | present |
| `finance/lending-night.ts#covenantsNight` | `:196` | yes | 1 | present |
| `observe.ts#buildObservation` | `:5509` | yes | n/a | present |
| `observe.ts#lenderObservation` | `:5444` | no | 2 | present |
| `observe-alerts.ts#namedDeadlines` | `:780` | yes | n/a | present |
| `tick.ts#runTick` | `:83` | yes | 9 | present |
| `ledger.ts#postLedgerEntry` | `:150` | yes | 517 | present |
| `scoring.ts#computeNav` | `:1141` | yes | 42 | present |
| `state/invariants.ts#assertStateInvariants` | `:256` | yes | 29 | present |
| `insurance-engine.ts#createInsurancePolicy` | — | yes | 9 | present |
| `insurance-engine.ts#indemnityCents` | — | yes | 17 | present |
| `options.ts#optionPremiumCentsPerUnit` | — | yes | 3 | present |
| `options.ts#shouldExerciseOption` | `:415` | yes | 2 | present |
| `options.ts#settleOptionPosition` | `:426` | yes | 5 | present |
| `negotiation.ts#createNegotiationSession` | `:373` | yes | 3 | present |
| `markets.ts#ForwardMarketingContract` | — | yes | 12 | present |
| `markets.ts#FUTURES_INITIAL_MARGIN_RATE` | — | yes | 7 | present |
| `market-system.ts#futuresSettlementEntries` | — | yes | 9 | present |

All prompt-cited symbols resolve in the current tree and have live occurrences beyond their declaration. The cross-instrument anchors above were checked for presence and live callers, not re-audited as separate entities (scope guardrail).

## Provider schema introspection (static)

Read-only import of `TOOL_REGISTRY` on 2026-12-29 (no dispatcher, no state mutation, no tick):

- `pledge_collateral`: includes `collateral_id`, `loan_id`, `collateralValueCents`, `collateral_value_cents`; `validateToolArgs` runs against `aliasExpandedSchema` so camelCase `collateralId`/`loanId` are accepted and normalized.
- `release_lien`, `pay_off_lien`, `record_collateral_pledge`, `record_lien_release`: include `collateral_id` and `loan_id`.
- `get_lender_status`: includes `whatIf`, `filedDocuments`, `rating`, `guaranteePct`, `guaranteedAmountCents`, `baseRateBps`, `debtCents`, `ebitdaCents`, `maxRatio`, `haircutPct`, `receivablesCents`, `inventoryCents`, `tierCapCents`, `openBreaches`, `day`.
- `request_credit`: includes `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`, `loan_id`; `borrow_operating_line` and `refinance_loan` include `consent`.
- `normalizeToolArgKeys` maps `collateral_id → collateralId` and `loan_id → loanId` (`registry-types.ts`).
- No duplicate `name` entries exist in `TOOL_REGISTRY` for the collateral tools (registry construction asserts uniqueness).

## Sale-outlet enumeration

`rg "lienSaleGuard\(|lienSaleStatusForLot\(|fishLienSaleGuard\(" src/farmbench --glob '!*.test.ts'`:
- 38 raw matches: 3 definitions (`lender.ts:912`, `:961`, `:992`) and 1 internal call inside `fishLienSaleGuard` (`lender.ts:998`), leaving **34 guard call sites across 21 files**.
- The full per-file table is in [stage-3](stage-3-pricing-and-settlement-math.md#sale-outlet-call-sites-34-guard-calls-21-files).
- The prompt's historical count of 17 is stale; the current tree has 34.

## Covenant-marker writer check

- `withCovenantMarker` is called in `src/` only at `tools/registry/finance.ts:484` for `COVENANT_NEW_DEBT_MARKER`.
- `COVENANT_COLLATERAL_SALE_MARKER` is only read (`lender.ts:1165`, `finance.ts:459`) and cleared (`lender.ts:877`); there is no writer. This is the evidence for LIEN-07.

## lat.md references

All touched docs resolve:

| Reference | Resolved |
|---|---|
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| root `README.md`, `CHANGELOG.md` | yes |

## What was not run

- No fixed-seed dispatcher probe (no operator authorization).
- No `bun test`, full check chain, or live model provider.
- No state or source file was mutated during this audit.

## Result

- Source anchors checked: all present; 0 missing.
- Sale-outlet guard calls verified in source: 34.
- Runtime-probed claims: 0.
- Overall entity verdict: **Partially functional**.

