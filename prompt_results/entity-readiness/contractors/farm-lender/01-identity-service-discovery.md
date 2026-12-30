# 01 — Identity, service ID and discovery

Verdict: **Partially functional**. The seven named credit tools are provider-visible exactly once with broad schemas, and `get_lender_status` now surfaces the catalog-named lender. The catalog remains descriptive: no engine code reads the named lender's contact/service area/response band, and the relationship state is split across the applications/funds seams rather than living in `lender.ts` alone.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Named primary lender | `src/farmbench/catalog/data/realism/lenders.json` `primary.name` | `Heartland Ag Credit Union` | source-verified |
| Named secondary lender | same `secondary.name` | `Prairie Production Credit Association` | source-verified |
| Catalog parse | `src/farmbench/catalog/finance.ts#parseLenderCatalog`, `namedLenderFromCatalog` | requires rules, unique ids; returns `lenders[0]` | source-verified |
| Catalog wired to engine economics | callers of `namedLenderFromCatalog` | only `get_lender_status` (display) | source-verified |
| Real relationship state | `programsState.applications` / `programsState.funds` read by `lender.ts`, `credit.ts`, `covenant-markers.ts` | split across `lender.ts` + `credit.ts` + `covenant-markers.ts` | source-verified |
| Seven credit tools registered once | `financeCreditToolEntries` in `src/farmbench/tools/registry/finance-credit.ts` | each appears once; `exportToolSchemas` shows count = 1 | source-verified |
| Extra/alias credit tools | `pay_off_lien`, `record_warehouse_receipt`, `record_collateral_pledge`, `record_lien_release` | present once each; aliases forward to canonical handlers | source-verified |
| Provider-visible count | `providerVisibleTools` / `exportToolSchemas` in `src/farmbench/tools/registry.ts` | all 13 credit names present; no duplicate tool names in registry (533 tools) | source-verified |
| Availability predicate | tool defs have no `available`/`prerequisite`; phase `M/A/E` | reachable in morning/afternoon/evening from the standard opening | source-verified |
| Schema admits handler args | `exportToolSchemas` for the seven tools; `TOOL_ARG_ALIASES` normalization | admits `documents`/`doc`/`documentIds`, `amountCents`/`amount`, `collateral_id`, `product`, `supplier_id`, `all`, `reinstate`, `projectionArtifactId` | source-verified |
| `get_lender_status` identity disclosure | `src/farmbench/tools/registry/finance.ts` (order 31) | returns `lenderIdentity.source = 'standalone_code_driven_lender'`, `namedCatalogProvider` filled when catalog is in context, plus notice | source-verified |
| Catalog/doc drift | `lat.md/catalog.md` | says `namedCatalogProvider: null`; source now returns the named provider when catalog is supplied | source-verified |

## Trace

- **Tool/action & schema.** `request_credit` (order 21.6), `file_lender_package` (21.65), `record_credit_denial` (21.7), `pledge_collateral` (21.8), `release_lien` (21.9), `pay_off_lien` (21.92), `record_returned_payment` (21.95), `clear_supplier_hold` (21.96), `record_warehouse_receipt` (21.93), `record_collateral_pledge` (21.95), `record_lien_release` (21.97) — all in `financeCreditToolEntries`, spread into `financeToolEntries` via `guardedFinanceCreditToolEntries` (`src/farmbench/tools/registry/finance.ts:334`) and then into `TOOL_REGISTRY`.
- **Registration/availability.** `toolViewFor`/`exportToolSchemas` emit one entry per name. `availableToolsForState` (morning/afternoon/evening) includes all of them because no `available` predicate and no `prerequisite` field exists on them. Direct check on the standard opening: all 13 names present in `availableToolsForState(state, 'morning')`.
- **Handler.** `request_credit` → `creditDecision`/`creditProductAvailable`; `file_lender_package` → `lenderDocumentEvidence` + `lenderPackageStatus` + `operatingLineLimit`; pledge/release → `recordCollateralPledge`/`recordLienRelease`; returned payment → ledger fee + rating + supplier hold.
- **Engine mutation.** `programsState.applications` (document/pledge/release/rating/denial/hold markers), `programsState.funds` (`lender_line_limit:*`, `lender_line_spread:*`, `lender_filed_day:*`, `collateral_value:*`, `credit_request_seq`, `credit_<scheduled>_rateBps`), `scheduled` (credit disbursement), `finance` (cash on fees/down payments), `ledger`.
- **Scheduler/Night.** `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:196`) calls `checkLenderCovenants` and `rolloverOperatingLine`; `interestAccrualNight` (`:103`) does `settleDueCreditDisbursements`.
- **Observation/alert.** `lenderObservation` (`src/farmbench/engine/observe.ts:5444`) and `deadlines` (`src/farmbench/engine/observe-alerts.ts` around `lender:review`, `lender:line`, `lender:covenant`), plus `NOTICE-COVENANT-WAIVER`, `NOTICE-COVENANT-DEFAULT`, `NOTICE-LINE-FROZEN`, `NOTICE-LINE-RESTORED`, `NOTICE-CREDIT-DISBURSED`, `NOTICE-RETURNED-PAYMENT`, `NOTICE-LIEN-RELEASE`, `NOTICE-COLLATERAL-PLEDGED`, `NOTICE-HOLD-CLEARED`.
- **Ledger/NAV.** `postLedgerEntry` for guarantee fee, down payment, waiver fee, returned-payment fee, reinstatement fee and operating-line payoff; `computeNav` includes operating and term debt.
- **Invariants.** `assertProgramsState` (`src/farmbench/engine/state/invariants-extra.ts:2271`) validates unique applications and bounded covenant markers; it does not validate identical duplicate `lender_doc:` names.

## Notes and gaps

- **Stub-vs-code gap:** the named catalog is descriptive only. No engine code compares the catalog lender against anything; the relationship is a single code-driven facility. This is accurately disclosed by `get_lender_status` (`lenderIdentity.notice`), but the catalog names should not be read as a provider identity the engine implements.
- **Catalog/doc drift** (Low): `lat.md/catalog.md` still says `namedCatalogProvider: null`; the source now fills it when `context.catalog.lender` is present.
- **Schema alias note:** provider schemas list `collateral_id` (snake case); handlers also accept `collateralId`, and `normalizeToolArgKeys` mirrors snake→camel before validation, so the provider path is consistent.
- **No `available` gate:** tools are always exposed, including when no lender engagement exists (which is by design for a read/query surface).
