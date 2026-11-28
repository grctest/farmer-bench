# Stage 1: Identity, service ID and discovery

Re-audit of the lender against current source for stage 1 of 13. Persona: seed `1 (fixed; used only for source-level control-flow/arithmetic reasoning)`, ruleset `standard`, horizon 365 days / 4 phases per day / 1,460 ticks. Source-only; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Seven credit tools: request_credit, file_lender_package, pledge_collateral, release_lien, record_credit_denial, record_returned_payment, clear_supplier_hold (plus pay_off_lien), in `tools/registry/finance-credit.ts#financeCreditToolEntries`. |
| Exported schema | Schemas admit the six package documents, collateral IDs and alternatives; `get_lender` now returns `lenderIdentity` with `namedCatalogProvider: null` and a stub notice (`finance.ts:1164-1169`). |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / validation | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Handler | `finance-credit.ts#file_lender_package:486-545` requires year-stamped markers including `lender_doc:cash_flow_projection:<consultId>`; `finance.ts#get_lender:1034+` computes terms; `lender.ts#lienSaleGuard` gates sales. |
| Engine mutation | `lender.ts#lenderPackageStatus#checkLenderCovenants#covenantResults#guaranteePricingCents` consume persisted state; pledges and lien releases persist as program application markers; fees post through the ledger. |
| Scheduler / Night caller | Covenant check runs Night at the covenant review day; pledge/lien release gates apply at every sale outlet. |
| Persisted state / invariants | Applications/funds under programsState; collateral pledges and lien releases validated by the invariant hub. |
| Observation / alert | `get_lender` publishes borrowingBaseCents, covenants, lineLimit, persistedLineLimitCents/persistedSpreadPts, standingBand, rollover and reviewWindowOpen. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants hub | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |
| Exact source symbols | tools/registry/finance-credit.ts#financeCreditToolEntries#file_lender_package; tools/registry/finance.ts#get_lender; lender.ts#lenderPackageStatus#lenderReviewWindowOpen#covenantResults#checkLenderCovenants#lienSaleGuard#guaranteePricingCents; credit.ts#CREDIT_PRODUCT_TERM_DAYS#creditRateBps |

## Stage-specific reality

lenders.json contains only lenders_rule_1/2 and is unreferenced; all terms are code constants in lender.ts. `get_lender` now discloses `namedCatalogProvider: null` but no named counterparty exists (H-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Named lender provider exists | `catalog/data/realism/lenders.json; finance.ts#get_lender:1164-1169` | source-verified | partial — H-1 |
| Package/covenant/lien/guarantee consume persisted truth | `lender.ts#lenderPackageStatus#checkLenderCovenants#lienSaleGuard#guaranteePricingCents` | source-verified | full |
| Six self-fileable documents yield full terms | `finance-credit.ts#file_lender_package:486-545` | source-verified | partial — M-2 |
| What-if overrides cannot be mistaken for filed terms | `finance.ts#get_lender:1036,1173; #lenderIdentity` | source-verified | full — L-3 fixed |
| Fees/liabilities counted in scoring and survive a tick | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | partial |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | partial |
| Settled | full |
| Repeatable | full |

## Findings

- **H-1 (High)** — No named lender exists; the lenders.json stub is unreferenced

## Stage verdict

Seven credit tools resolve once; the lender is code-driven and the stub is now disclosed, but no named counterparty exists (H-1).

Evidence class legend: **source-verified** = read directly from current `src/`; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not proof of today's behavior; **historical** = prior-report pointer only; **runtime-probed** = none (no fixed-seed dispatcher probe authorized). No runtime success is claimed.
