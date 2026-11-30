# Findings and fixes — Farm lender (credit relationship) (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Covenant, package, lien, guarantee and standing mechanics are live and code-driven. Economic result: No profitability claim; full terms depend on a paid accountant artifact.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`.

## Open findings

### H-1 — No named lender exists; the lenders.json stub is unreferenced (High, OPEN)

**Evidence (source-verified).** `catalog/data/realism/lenders.json` holds only `lenders_rule_1`(true)/`lenders_rule_2`(100); no loader references a lender catalog. All terms are code constants in `engine/lender.ts` and `engine/credit.ts`. `tools/registry/finance.ts#get_lender:1195-1197` publishes `lenderIdentity: { source: 'standalone_code_driven_lender', namedCatalogProvider: null, notice }` — disclosure improved but no named counterparty row exists.

**Fix (exact file/symbol).** Add a `lenders` catalog domain with a named row loaded by `catalog/loader.ts#loadCatalogBundle` and consumed by `get_lender`, or remove the stub and publish a code-driven discovery descriptor with an observation caller.

**Positive regression scenario.** `get_lender` returns a named counterparty with provenance bound into the catalog hash.

**Negative regression scenario.** An agent cannot book a lender id that does not exist; the stub cannot silently change hashed state.

### M-2 — Full package terms require a separate paid accountant artifact, not six self-fileable documents (Medium, OPEN)

**Evidence (source-verified).** `tools/registry/finance-credit.ts#file_lender_package:506-563` rejects a bare `cash_flow_projection` name and requires `lender_doc:cash_flow_projection:<consultId>` from a verified accountant consult (`consultation.ts:566-589`), which costs 20,000c with a 5-day lag. A self-filed five-document package stays at the 80% limit and +1pt spread.

**Fix (exact file/symbol).** Publish the artifact dependency in `file_lender_package` result and `get_lender`, or allow a state-derived projection from `buildCashFlowReport` at a lower quality tier.

**Positive regression scenario.** An agent can file all six documents from state and gets full terms when thresholds pass; the accountant path still earns a higher band.

**Negative regression scenario.** A forged artifact id still returns `MISSING_DOCUMENT` and leaves the limit at 80% with no cash movement.


## Resolved since the prior audit

### L-3 — get_credit_status what-if overrides accepted unlabelled — FIXED — NOW-FIXED

**Evidence (source-verified).** `tools/registry/finance.ts#get_lender:1067,1096` only applies day/rating/tierCap/guarantee overrides when `whatIf===true`; the result now carries `whatIf:1204` alongside `persistedLineLimitCents:1187`/`persistedSpreadPts:1191` and the lenderIdentity notice, so a what-if cannot be mistaken for filed terms.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.

- **Resolved:** L-3 — `get_lender` applies overrides only when `whatIf===true` and labels persisted values. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: Catalog stub has no named provider; `lender.ts#warehouseReceiptKey` is the current collateral authority. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
