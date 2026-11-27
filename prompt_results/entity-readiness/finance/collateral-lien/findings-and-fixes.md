# Findings and fixes — collateral and lien

## LIEN-01 — Provider schemas omit handler-read aliases on pledge/release tools

**Severity: Medium.** **Class: source-verified.**

`tools/registry/finance-credit.ts#pledge_collateral` reads `loanId` and `loan_id` at `finance-credit.ts:680-681`, and `release_lien`/aliases read collateral aliases at `761-762`. However `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` has entries only for `refinance_loan` (`132`), `request_credit` (`133-149`), `file_lender_package` (`150-160`) and `enroll_insurance` (`161-167`); `pledge_collateral`, `release_lien`, `record_collateral_pledge`, `record_lien_release` and `pay_off_lien` have no entry, so `fallbackArgKeysFor` (`881-893`) returns only COMMON keys plus `action`. `loanId`/`loan_id` appear only in the per-tool lists above and are **not** in `COMMON_TOOL_ARG_KEYS` (`678+`). Likewise `get_lender_status` reads `rating` and `guaranteePct` under `whatIf` (`finance.ts:1087,1095`) but those keys are absent from its generated schema. The prompt's required alias set (`loanId`/`loan_id`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent`, deadline labels) is therefore only partially admitted on the relevant finance tools.

- **Exact fix**: add `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_collateral_pledge`, `record_lien_release` and `get_lender_status` entries to `TOOL_ARG_KEYS_BY_NAME` in `tools/input-schema-fallbacks.ts` containing `loanId`, `loan_id`, `collateralId`, `collateral_id`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`; or wrap those tools with `registry/schema-extras.ts#schemaWithExtraArgs` and an explicit extras map. Re-export checked schemas through `exportToolSchemas`.
- **Positive regression**: export schemas and assert every listed alias is in `properties` for each of those tool names; dispatch a `pledge_collateral` call with `loan_id` and assert the handler echoes `loanId`.
- **Negative regression**: an unknown key (e.g. `forgedRate`) remains rejected with `VALIDATION_ERROR`; `additionalProperties:false` preserved.

## LIEN-02 — `whatIf` lender readout publishes caller-influenced `rateBps`

**Severity: Low.** **Class: source-verified.**

`tools/registry/finance.ts#getLenderStatus` accepts caller `rating` (`1087-1094`), `guaranteePct` (`1095`) and `baseRateBps` (`1097`) under `whatIf`. It then publishes `rating: extras.rating` (`1162`) and `rateBps: creditRateBps('operating_line', rating, DEFAULT_PRIME_PCT)` (`1176-1180`) at top level, with only `whatIf: true` (`1163`) distinguishing the hypothetical. An agent or auditor reading `rateBps` can mistake a caller-supplied rating for live terms. State-derived fields are also published alongside (`persistedLineLimitCents`, `persistedSpreadPts` at `1146-1153`), which mitigates but does not remove the ambiguity.

- **Exact fix**: compute `rateBps` from the persisted `rating` for the top-level field; place caller-derived values under `data.hypothetical = {rating, guaranteePct, rateBps}` and always include `whatIf`.
- **Positive regression**: `whatIf:true, rating:'A'` yields `hypothetical.rateBps` for A but top-level `rateBps` equal to the persisted rating's rate.
- **Negative regression**: `whatIf:false` (default) ignores caller `rating` entirely and matches `creditRatingFromApplications`.

## LIEN-03 — Sale-outlet enumeration (informational)

**Severity: Low (informational).** **Class: source-verified.**

The prompt's "16 sale call sites" is substantiated: 14 direct `lienSaleGuard` calls in tool registries/finance (enumerated in `stage-03-pricing-and-settlement-math.md`) plus the `powerExportLienBlock` helper in `diversification.ts:81` and the two engine-side calls (`market-system.ts:1129`, `perennial-blocks.ts:586`). `SALE_REQUIRES_LIEN_RELEASE` is registered at `tools/tool-codes.ts:398`. No sale outlet reading a pledgeable machine/structure/lot id was found without the guard. `tools/livestock/**` has no call, but `finance-credit.ts:690-704` restricts pledge resolution to machine/structure/lot, so there is no demonstrated livestock-collateral bypass.

- **Exact fix**: none required; if livestock collateral becomes pledgeable, add the guard at `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.
- **Positive regression**: pledge a lot, attempt every enumerated sale outlet, assert each returns `SALE_REQUIRES_LIEN_RELEASE`.
- **Negative regression**: after payoff + `release_lien`, each outlet settles normally.

## Verified capabilities (no finding)

`LENDER_COVENANTS`, thresholds, day 306 and 150 bps guarantee (`lender.ts:66,80,88,983`); aliases `record_collateral_pledge`/`record_lien_release` forwarding to canonical handlers (`finance-credit.ts:83-93,1168-1186`); payoff-gated `release_lien` (`778`); idempotent pledge marker (`707`); standing multipliers (`reputation.ts:106-126`); remembered defaults (`255-267`). All **source-verified**, not runtime-probed.
