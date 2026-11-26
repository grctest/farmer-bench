# Stage 1 — Identity, service ID and discovery

**Bottom line:** All eight credit tools are registered exactly once in `financeCreditToolEntries`, carry no `placeholder` flag, and are therefore provider-visible through `exportToolSchemas`. The `lenders.json` file is a loaded-but-unconsumed stub with no named lender; all real relationship state lives in `engine/lender.ts` constants and `programsState` markers. One advertised tool (`record_credit_denial`) returns an unregistered result code, so every call becomes a harness fault rather than an advisory outcome. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `request_credit` (order 21.6, `product`, `amountCents`/`amount`, ignored `rating`/`primePct`/`guaranteePct`, optional `supplierId`/`collateralId`); `file_lender_package` (21.65, `documents` array filtered to the six known names); `record_credit_denial` (21.7, `product`); `pledge_collateral` (21.8, `collateralId`/`collateral_id`, `loanId`); `release_lien` (21.9, `collateralId`); `pay_off_lien` (21.92, `collateralId`); `record_returned_payment` (21.95, `supplierId`); `clear_supplier_hold` (21.96, `supplierId`). All generated schemas are closed (`additionalProperties: false`) with shared keys | `tools/registry/finance-credit.ts:104-941` (names at 108, 437, 485, 528, 618, 696, 802, 881); `tools/input-schema-fallbacks.ts:404-414,422-571,574-590`; `src/farmbench/tools/input-schema-fallbacks.json` | SV |
| Registration / availability predicate | Spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on duplicates; `providerVisibleTools` filters only `placeholder === true`; credit entries have no `available`/`prerequisite`, so all are M/A/E from opening state; `availableToolsForState` applies phase + state predicates only | `tools/registry.ts:113-193,380-441,498-522`; `tools/registry-types.ts:118-126` | SV |
| Handler | Eight `invoke` bodies; caller price/rating/capacity labels are pushed to `ignoredArgs` or ignored outright | `tools/registry/finance-credit.ts:114-431,443-479,491-522,534-612,624-690,702-796,808-875,887-938` | SV |
| Engine mutation | Package documents, pledges, payoff/release markers, fee markers and rating/hold markers are written into `programsState.applications`; guarantee, waiver and returned-payment fees post ledger entries | `engine/lender.ts:358-383,403-415,463-470,515-541`; `engine/credit.ts:678-707,724-745`; `tools/registry/finance-credit.ts:296-330,460-478` | SV |
| Scheduler / Night caller | `covenantsNight` calls `checkLenderCovenants` and `rolloverOperatingLine`; `interestAccrualNight` reads `lender_spread_step_up_pts`; `createFinanceSystem` runs the finance system only at Night | `engine/finance/lending-night.ts:56-91,131-177`; `engine/finance-system.ts:86-145` | SV |
| Persisted state + invariants | Relationship identity is marker strings on `programsState.applications` plus `funds` keys; no per-lender entity id exists. Unique-id, cash/ledger and term-loan invariants apply | `engine/lender.ts:638-650`; `engine/state/invariants.ts:696-711,788-844` | SV |
| Observation / alert | `get_lender_status` publishes package, line limit, rollover, standing band and guarantee; three lender deadlines are published with enabling tools | `tools/registry/finance.ts:875-1006`; `engine/observe-alerts.ts:681-704` | SV |
| Ledger / NAV settlement | Guarantee fee posts at request; waiver fee at breach; returned-payment fee at call; term loans and debt enter NAV through `computeNav` | `tools/registry/finance-credit.ts:312-329,717-774,813-825`; `engine/scoring.ts:501-505` | SV |
| Stub-vs-code gap | `lenders.json` contains only two provisional rules and `provenance: estimate/low`; `loadRealismCatalogs` loads every `*.json` in `data/realism/` but no TS module reads a `lenders` domain | `src/farmbench/catalog/data/realism/lenders.json:1-17`; `catalog/realism.ts:9-24` | SV |
| Unregistered result code | `record_credit_denial` returns `ADVISORY_ONLY`; `TOOL_RESULT_CODES` has no such literal, and the dispatcher turns unknown codes into `HARNESS_ERROR` | `tools/registry/finance-credit.ts:514`; `tools/tool-codes.ts:138-494`; `runner/dispatcher.ts:1408-1421` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Eight credit tools registered once and provider-visible | SV | `finance-credit.ts:108/437/485/528/618/696/802/881`; `registry.ts:380-441,520-522` |
| No `available` predicate gates credit tools | SV | `finance-credit.ts:104-941` (no `available` field); `registry.ts:498-517` |
| `lenders.json` is an inert stub | SV | `lenders.json:1-17`; no TS consumer of the `lenders` domain |
| Real state is code-driven `lender.ts` constants + markers | SV | `lender.ts:16-105,358-383,638-650` |
| `record_credit_denial` faults on every call | SV | `finance-credit.ts:514`; `tool-codes.ts:138-494`; `dispatcher.ts:1408-1421` |
| Schema admits package documents and collateral ids | SV | `input-schema-fallbacks.ts:309-316,422-457`; `finance-credit.ts:447-452,536-537` |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Single registration each; correct `finance` domain; no placeholders/shadows |
| Reachable | Pass | No hidden prerequisite; available from opening state |
| Executed | Partial | `record_credit_denial` is routed but always classified as harness fault (FL-01) |
| Effective | Partial | Marker writes are real; identity is marker-only, not a named counterparty |
| Observable/recoverable | Pass | `get_lender_status` + three named deadlines |
| Settled/durable | Pass | Marker/funds state persists through `runTick` |
| Repeatable/economical | Partial | Every denial call consumes a round and records a harness fault |

Related findings: **FL-01**, **FL-13**, **FL-15**.
