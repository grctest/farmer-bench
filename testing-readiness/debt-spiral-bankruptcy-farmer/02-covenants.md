# Stage 2 — Covenants

**Verdict: UNGUARDED.** The covenant engine is fully specified and the Night call site exists, but the only writer the agent has cannot satisfy the published package, and the uncured-breach path crashes state validation.

## Intent (docs)

`lat.md/finance.md#Lender covenants and collateral` says covenants, collateral pledges and review windows are enforceable constraints on sales and cash; `covenantRemedy` applies the remedy and `lienSaleGuard` governs pledged assets. `lat.md/finance-night.md#Lending and covenants` says covenants can trigger failure finalization. `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` defines lender terms.

## Code trace

- `src/farmbench/engine/lender.ts:53` `LENDER_COVENANTS` (7 tests), `:67` `COVENANT_THRESHOLDS` (min working capital 500,000c, max debt/NAV 0.6, min current ratio 1.2, capex cap 200,000c); `:95` `lenderReviewWindowOpen` (days 1–30 and ≥275); `:229` `covenantResults`; `:300` `covenantRemedy` (waiver fee 25,000c × breach count, +1 pts rate step-up, cure-by day 306).
- `src/farmbench/engine/lender.ts:40-47` `LENDER_PACKAGE_DOCUMENTS` = `balance_sheet, cash_flow_projection, prior_year_tax_return, insurance_proof, lease_copies, crop_plan`.
- `src/farmbench/engine/lender.ts:574` `checkLenderCovenants` — **early return at `:579` when `clock.day < 306`, and at `:581` when no `lender_doc:` markers exist.** On first breach it posts the waiver fee and a `COVENANT_WAIVER` notice (`:597-653`). Past day 306 with an existing waiver and no default it writes `defaultedLoanId: 'COVENANT'` at **`:663`** and a `COVENANT_DEFAULT` notice.
- `src/farmbench/engine/state/invariants.ts:727-732` — requires `defaultedLoanId` to match a real term loan, else `throw new TypeError('defaulted loan must remain in finance state')`.
- `src/farmbench/engine/finance/lending-night.ts:104` calls `checkLenderCovenants(state, clock, computeNav(state).total)` — the call site is live.
- `src/farmbench/tools/registry/finance-credit.ts:323` `file_lender_package` — the **only** production writer of `lender_doc:` markers (`:351`). Its `known` set at `:332-337` is `cash_flow_projection, farm_plan, financial_statements, tax_returns` — **five of the six required documents are unfileable**.
- `src/farmbench/engine/lender.ts:360` `recordCollateralPledge`, `:404` `recordLienRelease`, `:447` `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` for pledged assets without consent.
- `src/farmbench/tools/registry/finance-credit.ts:418` `pledge_collateral` records `collateral_value:` in funds and returns `borrowingHeadroomCents` (`:485`); `src/farmbench/engine/finance.ts:29` `borrowOperatingLine` still caps at the fixed `operatingLineCents`, and `src/farmbench/tools/registry/finance.ts:1028` uses `borrowingBaseCents` only in the status calculator. No tool raises the line (writers: `scenario.ts:414`, `lender.ts:711` freeze only).

## Observed gates / codes (real seed-1 probe output)

| Probe | Result |
|---|---|
| `checkLenderCovenants` with no `lender_doc:` marker, day 310 | **unchanged state** (inert until a package is filed) |
| `file_lender_package {documents: [all six required ids + farm_plan, financial_statements, tax_returns]}` | `OK`, but accepted only `["cash_flow_projection","farm_plan","financial_statements","tax_returns"]`; `filedCount:4` |
| `lenderPackageStatus(lenderFiledDocuments(...))` | `{complete:false, missing:["balance_sheet","prior_year_tax_return","insurance_proof","lease_copies","crop_plan"]}` — **permanently unreachable** |
| `operatingLineRollover({day:275, packageStatus: above, openBreaches:0})` | `{rollsForward:false, reason:'PACKAGE_INCOMPLETE'}` |
| Dispatcher `get_lender_status {}` | `package.complete:false`, `lineLimit:{limitCents:0, spreadPts:1}`, `rollover.reason:'NOT_YET_DUE'`, `standingBand:'WATCH'` — argument-derived |
| `checkLenderCovenants` with one `lender_doc:balance_sheet`, day 310, NAV −1M | 4 breaches; waiver fee posted (25,000×4 = 100,000c), `covenant_waiver:0`, `lender_cure_by:0:306`, four `covenant_breach_open:0:*`, `COVENANT_WAIVER` notice |
| Same state advanced to day 311 | `defaultedLoanId:'COVENANT'`; **`assertStateInvariants` THREW `defaulted loan must remain in finance state`** |
| `lienSaleGuard` with pledge only | `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:'lender is co-payee on pledged proceeds'}`; after `release_lien` → `{allowed:true}` |
| Dispatcher `pledge_collateral {collateralId:'utility_tractor_75'}` → `sell_machine` | `OK`, headroom `600000c`; **pledged machine sold `OK`** (proceeds 538,264c) — guard not wired into `sell_machine` |
| Dispatcher `sell_spot` with pledged lot / after `release_lien` | `SALE_REQUIRES_LIEN_RELEASE` → `INVALID_SALE` (no such lot) — guard works on the spot-sale path |
| `borrow_operating_line` after a $1M pledge | `INVALID_AMOUNT` above the unchanged 5,000,000c line despite reported 600,000c headroom |

Engine sanity checks that *do* work: `covenantRemedy(0)` → `{breached:false}`; `covenantRemedy(2)` → waiver 50,000c, step-up 1, cure day 306; `lenderReviewWindowOpen(1)=true, (100)=false, (275)=true`.

## Is the agent told the enabling remedy?

No. `get_lender_status` reports `package.missing` names that the filing tool silently drops; there is no `enablingTool` or accepted-alias list in the response. `file_lender_package` returns `OK` with only the accepted `documents`, so a caller that submitted the published six sees `OK` but cannot tell four were discarded until it re-reads `get_lender_status` (which still asks for the unfileable names). The covenant default sentinel is not documented as a failure mode and produces a harness-style invariant error rather than a `COVENANT_DEFAULT`-coded tool result reaching the agent.

## Cross-relevance (agent-readiness-v2)

- `agent-readiness-v2/land-expansion-leasing-farmer/findings-and-fixes.md` **LE-04** ("collateral pledges do not increase borrowing capacity") — confirmed; `pledge_collateral` now reports headroom but the line is still fixed.
- **LE-05** ("covenants inert; default sentinel violates invariant") — **partially stale**: the "no `lender_doc` writer" half is fixed by `file_lender_package`; the invalid sentinel is confirmed at runtime. The document-vocabulary mismatch is a new finding not recorded in v2.
- LE-01 (`get_lender_status` is an argument calculator) — confirmed in the current tree.
- `agent-readiness-v2/adaptive-strategy-switching-farmer/stage-5-pivot-exit-and-rescope.md` item 4 explicitly records the **lien guard bypass** on `sell_machine`/`sell_land`/`sellLivestock`; this audit reproduces it for `sell_machine`.

## Proposed fix (prose only — not implemented)

1. `src/farmbench/tools/registry/finance-credit.ts#file_lender_package`: derive `known` from `LENDER_PACKAGE_DOCUMENTS` (or add explicit aliases `financial_statements→balance_sheet`, `tax_returns→prior_year_tax_return`, plus writers for `insurance_proof`, `lease_copies`, `crop_plan`); return rejected ids in `data`.
2. `src/farmbench/engine/lender.ts#checkLenderCovenants`: replace `defaultedLoanId:'COVENANT'` (`:663`) with a dedicated `covenantDefault: true` flag added to `FinanceState` (`src/farmbench/engine/state/finance-state.ts`) and validated by `src/farmbench/engine/state/invariants.ts`, or point it at a real term-loan id; keep `COVENANT_DEFAULT` notice.
3. `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral`: raise `operatingLineCents` by `pledgedCollateralHeadroomCents(funds)` (with a documented cap) or add an `increase_operating_line` tool; make `src/farmbench/engine/finance.ts#borrowOperatingLine` cap against the borrowing base as well as the line.
4. Wire `src/farmbench/engine/lender.ts#lienSaleGuard` into `sell_machine` (`tools/registry/machinery.ts:358`), `sell_land` (`tools/registry/leases.ts:296`) and `sellLivestockProduct` (`tools/livestock/registry-livestock-sales.ts`), returning `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'`.
5. `src/farmbench/tools/registry/finance.ts#get_lender_status`: read package/breaches/day/line from state and add `enablingTool` to each missing-document entry.

See `findings-and-fixes.md` F-02, F-03, F-04 (Critical/High).
