# Findings and fixes — Farm lender (credit relationship)

All findings below were re-derived from current `src/` on this re-run. Evidence labels: **source-verified** (read directly from current source), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No dispatcher probe was run and no runtime success is claimed.

Severity: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead/materially misleading/economically exploitable/major compliance gap), Medium (partial mechanic/hidden state/material agent friction), Low (localized schema/document/helper drift).

## Current findings

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named lender exists; the lenders.json stub is unreferenced |
| M-2 | Medium | 2 | Full package terms require a separate paid accountant artifact, not six self-fileable documents |

## H-1 — No named lender exists; the lenders.json stub is unreferenced (High)

**Evidence (source-verified).** `src/farmbench/catalog/data/realism/lenders.json` holds only lenders_rule_1 (true) and lenders_rule_2 (100); no loader references a lender catalog. All terms are code constants in `engine/lender.ts` and `engine/credit.ts`. `finance.ts#get_lender:1164-1169` now publishes `lenderIdentity: { source:'standalone_code_driven_lender', namedCatalogProvider:null, notice:... }` — disclosure improved, but no named counterparty row exists.

**Fix (exact file/symbol).** Add a `lenders` catalog domain with a named lender row loaded by `catalog/loader.ts#loadCatalogBundle` and consumed by `get_lender`, or remove the stub and publish a code-driven discovery descriptor with an observation caller.

**Positive regression scenario.** get_lender returns a named counterparty with fee/limit/term provenance and the catalog hash binds those terms.

**Negative regression scenario.** An agent cannot book a lender id that does not exist; the stub cannot silently change hashed state.

## M-2 — Full package terms require a separate paid accountant artifact, not six self-fileable documents (Medium)

**Evidence (source-verified).** `tools/registry/finance-credit.ts#file_lender_package:486-545` rejects a bare cash_flow_projection name and requires `lender_doc:cash_flow_projection:<consultId>` from a verified accountant consult (`consultation.ts:565-589`), which costs 20,000c with a 5-day lag. A self-filed five-document package stays at the 80% limit and +1pt spread.

**Fix (exact file/symbol).** Publish the artifact dependency in `file_lender_package` result and get_lender (including enabling tool `manage_consultation action=request specialistId=accountant`), or allow a state-derived cash-flow projection from buildCashFlowReport at a lower quality tier.

**Positive regression scenario.** An agent can file all six documents from state and receives full terms when thresholds pass; the accountant path still grants a higher band.

**Negative regression scenario.** A forged artifact id still returns MISSING_DOCUMENT and leaves the limit at 80% with no cash movement.

## Now-fixed items (stale findings resolved in current source)

### L-3 — get_credit_status what-if accepted caller overrides unlabelled — FIXED

**Evidence (source-verified).** `tools/registry/finance.ts#get_lender:1036` only applies day/rating/tierCap/guarantee overrides when `whatIf === true`; the result now carries `whatIf` (:1173) alongside `persistedLineLimitCents`/`persistedSpreadPts` (:1156-1163) and a lenderIdentity stub notice, so a what-if line cannot be mistaken for filed terms.

This stale finding is no longer reported as an open gap; it is retained here as a separately labeled now-fixed item so the re-run is auditable.
