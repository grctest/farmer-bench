# Findings and fixes — Farm lender (credit relationship)

All findings below are **source-verified** against the current `src/` tree;
arithmetic implications are labeled **source-derived**. No runtime success is
claimed, and no dispatcher probe was executed. Severity: Critical (core-loop
blocker/state corruption/harness crash/money mint), High (advertised capability
dead/materially misleading/economically exploitable/major compliance gap),
Medium (partial mechanic/hidden state/material agent friction), Low (localized
schema/document/helper drift).

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named lender exists; the lenders.json stub is unreferenced |
| M-2 | Medium | 2 | Full package terms require a separate paid accountant artifact, not six self-fileable documents |
| L-3 | Low | 11 | get_credit_status what-if accepts caller overrides for day, rating, tier cap and breaches |

## H-1 — No named lender exists; the lenders.json stub is unreferenced (High)

**Evidence (source-verified).** `src/farmbench/catalog/data/realism/lenders.json` contains only `lenders_rule_1: true` and `lenders_rule_2: 100`; `src/farmbench/catalog/data/finance/README.md` lists only `finance.json`, and no loader in `src/farmbench/catalog/*.ts` references a lender catalog. All real terms are code constants in `src/farmbench/engine/lender.ts` and `credit.ts`.

**Fix (exact file/symbol).** Either add a `lenders` catalog domain with a named lender row (id, name, terms) loaded by `src/farmbench/catalog/loader.ts#loadCatalogBundle` and consumed by `get_lender_status`, or remove the stub and publish `INSURANCE_ADJUSTER_SERVICE`-style discovery descriptor for the code-driven lender in `src/farmbench/engine/lender.ts` with an observation caller.

**Positive regression scenario.** `get_lender_status` returns a named counterparty with fee/limit/term provenance and the catalog hash binds those terms.

**Negative regression scenario.** An agent cannot book a lender id that does not exist; the stub cannot silently change hashed state.

## M-2 — Full package terms require a separate paid accountant artifact, not six self-fileable documents (Medium)

**Evidence (source-verified).** `src/farmbench/tools/registry/finance-credit.ts#file_lender_package` rejects a bare `cash_flow_projection` name and requires `lender_doc:cash_flow_projection:<consultId>` produced by a verified accountant consult (`finance-credit.ts:486-545`; `consultation.ts:565-589`). That consult costs 20,000c (`SPECIALISTS.accountant`) and has a 5-day lag, so an agent that files the other five documents still gets the 80% limit and +1pt spread.

**Fix (exact file/symbol).** Publish the artifact dependency in `file_lender_package`'s result and in `get_lender_status` (including the enabling tool `manage_consultation action=request specialistId=accountant`), or allow a state-derived cash-flow projection from `buildCashFlowReport` with a lower quality tier so a complete six-document package is reachable without a paid consult.

**Positive regression scenario.** An agent can file all six documents from state and receives full terms when thresholds pass; the accountant path still grants a higher-quality band.

**Negative regression scenario.** A forged artifact id still returns `MISSING_DOCUMENT` and leaves the limit at 80% with no cash movement.

## L-3 — get_credit_status what-if accepts caller overrides for day, rating, tier cap and breaches (Low)

**Evidence (source-verified).** In src/farmbench/tools/registry/finance.ts#get_credit_status (lines 1080-1100), caller values for effectiveDay, effectiveOpenBreaches, effectiveTierCap, rating, guaranteePct and guaranteedAmountCents overwrite state-derived inputs before lenderStandingBand/operatingLineLimit are computed. The result is an advisory readout, not a posting, but a provider can mistake the what-if lineLimit/pricing for filed terms.

**Fix (exact file/symbol).** In src/farmbench/tools/registry/finance.ts#get_credit_status, echo overridden inputs in an `ignoredForSettlement` array and label the returned `lineLimit`/`standingBand` as `whatIf: true`, or refuse caller-supplied overrides and read only from state.

**Positive regression scenario.** A what-if response carries `whatIf: true` and cannot change a filed line limit; a real filing still derives band and limit from state.

**Negative regression scenario.** A forged `rating: 'A'` or `openBreaches: 0` cannot raise an actual borrowing limit or spread.

## Absent or stale symbols noted

- `lenders.json` exists only as a realism stub; no loader references it. The prompt's 'stub with no named lender' is correct in substance but the file is not in `catalog/data/finance/`.
- `request_credit`, `file_lender_package`, `pledge_collateral`, `release_lien`, `record_credit_denial`, `record_returned_payment` and `clear_supplier_hold` all exist exactly once; the prompt's 'six' count understates the seven named tools (plus `pay_off_lien` and aliases).
- `lienSaleGuard`, `guaranteePricingCents`, `covenantResults`, `checkLenderCovenants` and `lenderPackageStatus` all have live callers.
