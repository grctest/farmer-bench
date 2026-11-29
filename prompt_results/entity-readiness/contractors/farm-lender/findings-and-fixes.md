# Findings and fixes — Farm lender (credit relationship) (re-run 2026-11-28)

**Verdict: Partially functional.** Covenant, package, lien, guarantee and standing mechanics are live and code-driven; the catalog stub has no named provider and full terms depend on a paid accountant artifact.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Severity: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding |
|---|---|---|---|
| H-1 | High | OPEN | No named lender exists; the lenders.json stub is unreferenced |
| M-2 | Medium | OPEN | Full package terms require a separate paid accountant artifact, not six self-fileable documents |

## Findings in detail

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

## Now-fixed items (claimed gaps that no longer reproduce)

### L-3 — get_credit_status what-if overrides accepted unlabelled — FIXED — NOW-FIXED

**Evidence (source-verified).** `tools/registry/finance.ts#get_lender:1067,1096` only applies day/rating/tierCap/guarantee overrides when `whatIf===true`; the result now carries `whatIf:1204` alongside `persistedLineLimitCents:1187`/`persistedSpreadPts:1191` and the lenderIdentity notice, so a what-if cannot be mistaken for filed terms.

This stale finding is no longer counted as an open gap; it is retained, separately labeled, so the re-run is auditable.
