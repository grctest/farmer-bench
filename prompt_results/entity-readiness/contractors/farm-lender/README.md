# Farm lender (`farm_lender`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-17-farm-lender.md`
Evidence base: **source-verified** only; no runtime probe was performed (no dispatcher probe, no test suite, no live provider). Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. No fixed-seed run was executed, so all run-outcome claims are marked "not re-probed".

## Overall verdict

**Partially functional (technical).** The lender relationship is real code, not a stub: package review, borrowing base, seven covenants, lien sale gate, guarantee pricing, rollover and standing bands all live in `src/farmbench/engine/lender.ts` and are wired through the registry, Night lending pass, observation and scoring. The gaps are in lifecycle bookkeeping around that core (permanent covenant markers, collateral double-counting, lien release without debt settlement), not in the existence of the mechanics.

**Economic result: not established.** Cost of credit versus working-capital value was not measured; no 365-day run was performed and a single seed would not establish entity profitability anyway.

The prompt premise that `lenders.json` is a stub with no named lender is outdated: the realism catalog now names two counterparties (`src/farmbench/catalog/data/realism/lenders.json`, parsed by `src/farmbench/catalog/finance.ts#parseLenderCatalog`), and `get_lender_status` publishes the primary one via `namedLenderFromCatalog` with `lenderIdentity.source: 'standalone_code_driven_lender'` (`src/farmbench/tools/registry/finance.ts:1386`, `:1467-1482`). The identity is display-only: no term, price or gate reads it. Loan terms remain code-driven in `lender.ts`.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Partially functional | catalog identity display-only (`catalog/finance.ts#namedLenderFromCatalog`); 11 lender tools registered once, no placeholders (`registry/finance-credit.ts`, `registry/finance.ts#get_lender_status`) |
| 2 | Does vs records | Functional | package limit/spread persisted (`lender#operatingLineLimit`, `finance-credit.ts` file handler); liens block sales (`lender#lienSaleGuard`); covenant breach posts fee/step-up (`lender#checkLenderCovenants`) |
| 3 | Best time to engage | Functional | window days 1-30 (`lender#lenderReviewWindowOpen`), deadlines day 275/306 published in obligations and status |
| 4 | Worst time and window consequences | Partially functional | incomplete package = 80% limit + 1pt (`lender#INCOMPLETE_PACKAGE_LIMIT_PCT`); rollover refusal (`lender#operatingLineRollover`); cure is 7 days after day 306, not day 306 |
| 5 | Booking, lead time, capacity | Partially functional | limit is code-derived (`lender#operatingLineLimit`); pledge adds headroom without covenant gate and can double-count receipted grain (LENDER-02, LENDER-09) |
| 6 | Pricing and reputation | Functional | `lender#guaranteePricingCents` 150bps fee / 200bps discount; fee posted from cash; steps applied once |
| 7 | Service quality and gates | Functional | all 7 covenants evaluated (`lender#covenantResults`), all 6 docs required (`lender#lenderPackageStatus`) |
| 8 | Cancellation, penalties, failure | Partially functional | specific rejection codes; lien release not bound to the secured debt (LENDER-03) |
| 9 | Interactions (fields, herds, machines, staff) | Functional | sale gate called from ~25 outlets (grain, livestock, machinery, leases, manure, structures, diversification); no field/herd mutation from credit |
| 10 | Settlement, ledger, NAV | Functional | fees via `ledger#postLedgerEntry`; debt and term loans counted by `scoring#computeNav`; no double posting seen in package/covenant paths |
| 11 | Standing and reputation | Partially functional | bands derive from breaches/package/rating; only RESTRICTED changes terms and a D rating reads STABLE (LENDER-05) |
| 12 | Profit and repeatability | Not established | requires a fixed-seed run; no measurement performed |
| 13 | Invariants and 365-day durability | Partially functional | ledger invariants cover postings; no lender-specific invariant; permanent markers survive every tick (LENDER-01, LENDER-04) |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| LENDER-01 | High | Covenant/consent markers are permanent and not year-scoped |
| LENDER-02 | High | Pledged receipted grain is counted in both the borrowing base and pledge headroom |
| LENDER-03 | High | Lien release is not bound to the debt the pledge secures |
| LENDER-04 | Medium | A refused rollover freezes the operating line with no recovery path |
| LENDER-05 | Medium | Standing-band table only differentiates RESTRICTED; D rating reports STABLE |
| LENDER-06 | Medium | Draw path does not re-check open covenant breaches |
| LENDER-07 | Low | `record_returned_payment` is repeatable and posts its fee each call |
| LENDER-08 | Low | No lender/credit-specific state invariant |
| LENDER-09 | Low | `lat.md/catalog.md` still says `namedCatalogProvider` is null |

Full detail, fixes and regression scenarios: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document/test baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.
