# Finance and land reports - verification walkthrough

> Verification of the 12 `finance-*.md` and 10 `land-*.md` acceptance criteria in `gameplay_ux_reports/plan-prompt/` against the current Guided Farm UI, server projection and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists. No build, typecheck or test run was performed for this review; results come from reading the code and the committed tests.

Shared surfaces referenced below: `src/_astro/src/components/game/office-dialog.tsx` (desk registry), `src/_astro/src/components/game/finance-desk.tsx` (FinanceDesk), `src/_astro/src/components/game/land-desk.tsx` (LandDesk), `src/_astro/src/components/game/market-desk.tsx` (MarketDesk), `src/_astro/src/components/game/market-depth.tsx` (PositionBook, MarketingSignals), `src/_astro/src/components/game/settlement-desk.tsx` (SettlementDesk), `src/_astro/src/components/game/storage-desk.tsx` (StorageDesk), `src/_astro/src/components/game/water-desk.tsx` (WaterDesk), `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog), `src/_astro/src/components/game/journal-panel.tsx` (JournalPanel), `src/_astro/src/islands/RunDetail.tsx` (AI run replay), `src/_astro/src/api/types.ts` re-exporting `src/_elysia/app/src/protocol.ts#FinanceView`, and the engine tests under `tests/`.

## finance-01-operating-line.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `finance-desk.tsx:411` Credit line panel reads the line; draw/repay are only specialist form actions (`action-catalog.ts:1048`), no guided open/draw/repay card |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic Details -> Review -> "Do it" in `action-dialog.tsx:101`; no draw preview with rate, fee, next payment or deadline |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` last-result Receipt with details; inbox in `history-desk.tsx:191` |
| 4 | Open, draw, repay and read cost without JSON | partial | `finance-plan.ts:211` creditLine read-out and `finance-desk.tsx:431` drawn/available; `borrow_operating_line`/`repay_operating_line` (`src/farmbench/tools/registry/finance.ts:353`, `:467`) are generic forms |
| 5 | Terms read-only and derived from prime/standing | partial | Desk shows reported limit/drawn/rate read-only; engine discloses prime/rate (`tests/unit/admin-fixes-finance.test.ts:117`); no prime or standing terms in the UI |
| 6 | Draw preview shows rate, fee, next payment, deadline | unmet | No draw preview surface; only the Obligations deadline list (`finance-desk.tsx:558`) |
| 7 | Covenants, collateral and check day visible before breach | met | Covenant table with threshold/actual/status/days left (`finance-desk.tsx:770`; `finance-plan.ts:319`) and collateral table (`finance-desk.tsx:694`) |
| 8 | Missed deadline/breach recoverable and remembered | partial | Deadline list (`finance-desk.tsx:558`) and breach badge (`finance-desk.tsx:161`); no recovery action and no remembered outcome receipt |
| 9 | Every cash movement posts exactly once | partial | Engine ledger invariants (`tests/property/engine/ledger.test.ts`); no UI reconciliation for draws or repayments |
| 10 | Draw preview labelled estimate; posted interest/fees settled | unmet | No draw preview; receipt only labels reported fields estimate/settled (`finance-desk.tsx:145`) |
Notes: The Money desk reads the line and exposes covenants/collateral, but draws and repayments stay generic tool forms with no cost preview.

## finance-02-term-loan.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `finance-desk.tsx:611` Loans table plus specialist loan actions; no guided take/pay flow |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no loan, payment or refinance preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; `history-desk.tsx:191` |
| 4 | Take a loan, see schedule, make a payment without JSON | partial | Loan row principal/rate/payment/due/remaining (`finance-plan.ts:175`) and detail (`finance-desk.tsx:526`); no amortisation schedule; repay/refinance are generic forms |
| 5 | Rate and terms read-only from lender state | partial | Read-only table cells; engine derives prime/rate (`tests/unit/admin-fixes-finance.test.ts:117`); no lender-state explanation in the UI |
| 6 | Collateral and lien gate visible before and after | partial | Collateral table (`finance-desk.tsx:694`); lien gate only surfaces as an engine refusal (`tests/collateral-receipt.test.ts:102`), no block card |
| 7 | Covenants and check day visible ahead | met | `finance-desk.tsx:770`; check day becomes `daysLeft` in `finance-plan.ts:337` |
| 8 | Amortisation table reconciles to ledger | unmet | No amortisation table anywhere in the UI |
| 9 | Refinancing shows fees and break-even | unmet | `refinance_loan` exists (`src/farmbench/tools/registry/finance.ts:608`); no fee or break-even surface |
| 10 | Offer payment/total interest are lender terms; ledger settled | partial | Receipt estimate/settled labels (`finance-desk.tsx:145`); no offer-vs-ledger reconciliation |
Notes: The desk reads reported loan terms, but schedules, payment flow and refinance economics are missing.

## finance-03-crop-insurance-policy.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided claim button (`finance-desk.tsx:383`) and policy table; buying/reporting remain generic actions |
| 2 | Expensive/irreversible action has preview + confirmation | met | Claim wizard PreviewPanel (`insurance-claim-wizard.tsx:90`) then ActionDialog Review/confirm (`action-dialog.tsx:118`) |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; policy/claim rows in `finance-desk.tsx:836` |
| 4 | Buy, report, claim, settlement without JSON | partial | Claim wizard (`insurance-claim-wizard.tsx:17`) and policy table; `enroll-insurance` is a generic action (`action-catalog.ts:720`); no settlement view |
| 5 | Three deadlines shown from live policy and actionable | partial | `insurance-plan.ts:187` warns on any deadline field within 14 days; no explicit report/claim/appeal trio and no action link per deadline |
| 6 | Coverage, premium, exclusions clear before buying | partial | Coverage/premium/deductible columns (`finance-desk.tsx:846`); exclusions are not shown |
| 7 | Prevented planting is a separate, explained path | partial | `pp-claim` action exists with description (`action-catalog.ts:713`); no dedicated explanation or eligibility surface |
| 8 | Indemnity math visible at settlement | unmet | Only the estimate line (`insurance-plan.ts:208`); no settlement math |
| 9 | Wizard indemnity estimate; adjuster settlement settled | met | `insurance-plan.ts:208` always appends "estimate"; `insurance-plan.test.ts:97` asserts it is never a settled number |
Notes: The claim wizard is real and honest about estimates; policy buying, deadline triage and settlement math are missing.

## finance-04-option-position.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Open option action (`action-catalog.ts:483`) and position book (`market-depth.tsx:627`); no guided decide sheet |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no option premium/margin preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; option rows in `market-depth.tsx:627` |
| 4 | Explain premium, strike, break-even, expiry after one option | partial | Position book shows premium/strike/mark/status (`market-depth.tsx:642`); no break-even and no expiry (`OptionPositionView`, `src/_elysia/app/src/protocol.ts:678`) |
| 5 | Decide sheet: cash needed, net after premium, do-nothing | unmet | No decide sheet |
| 6 | Missed expiry produces a receipt, not silent loss | unmet | No expiry receipt surface |
| 7 | Pledged/covenant block names reason and release path | unmet | No block UI in the option flow |
| 8 | Player never types a price; terms/marks from game | partial | Premium and mark are engine values; `strikeCentsPerUnit` is a caller input (`src/farmbench/tools/registry/advanced-systems.ts:869`) |
| 9 | AI cockpit replays an option decision without changing the farm | partial | Replay/transcript tabs exist (`RunDetail.tsx:33`); no option-specific replay or decision view |
Notes: Positions are readable, but the decision, expiry and block paths have no UI.

## finance-05-futures-position.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Open futures action (`action-catalog.ts:469`) and position book (`market-depth.tsx:551`); no guided hedge flow |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no margin or liquidation preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; futures rows in `market-depth.tsx:579` |
| 4 | Explain maintenance margin and loss beyond margin | partial | Entry/mark, unrealised, margin and margin-cover gauge (`market-depth.tsx:590`); no maintenance-margin explanation |
| 5 | Margin call shows shortfall, deadline and two legal actions | partial | Risk banner names "Add margin or reduce the position" (`market-depth.tsx:572`); no shortfall amount, deadline or action buttons |
| 6 | Losses past margin appear in payable wall and NAV | partial | Debt/NAV gauge (`finance-desk.tsx:220`); no payable wall |
| 7 | Missed call produces liquidation receipt with recovery path | unmet | No liquidation receipt |
| 8 | Hedge view makes cash-crop/futures offset understandable | unmet | No hedge view |
| 9 | AI cockpit replays each mark, call and cure without changing farm | partial | `RunDetail.tsx:33` replay/transcript only; no mark/call/cure view |
Notes: Margin risk is flagged, but the call economics and consequences are not surfaced.

## finance-06-forward-marketing-contract.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Sign contract action (`action-catalog.ts:415`) and market records; no guided contract flow |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no signing review |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; contract rows in `market-desk.tsx:188` |
| 4 | Explain forward, HTA, basis and minimum-price contracts | partial | Contract terms show fee bands/defaults (`market-depth.tsx:458`); no contract-type explanation |
| 5 | Signing review always shows delivery obligation and default consequence | partial | `ContractTermsView` carries fee bands/default markers (`src/_elysia/app/src/protocol.ts:760`); the sign form is generic and has no delivery-obligation review |
| 6 | Delivery progress, receivable, final payment visible | partial | Delivery queue shows status/due/remaining (`settlement-desk.tsx:282`); receivable and final payment only through the ticket receipt (`settlement-desk.tsx:415`) |
| 7 | Buyer default explained, priced, remembered, recovery | partial | Default markers (`market-depth.tsx:471`) and appeal action (`action-catalog.ts:567`); no priced/remembered default receipt |
| 8 | Pledged lot blocked with reason and release path | partial | Engine guard names `pay_off_lien` (`tests/collateral-receipt.test.ts:103`); UI shows a generic error (`action-dialog.tsx:232`), no release path |
| 9 | AI cockpit follows one contract signing to settlement | partial | `RunDetail.tsx:33` transcript/replay only; no contract-specific view |
Notes: Contract records and settlement queues exist; the signing review and default recovery story do not.

## finance-07-collateral-lien.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Collateral table (`finance-desk.tsx:694`) and pledge action (`action-catalog.ts:727`); no guided pledge/release flow |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no pledge or release preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; collateral rows in `finance-desk.tsx:722` |
| 4 | Explain why a pledged asset cannot be sold and how to get it back | partial | Lien ratio gauge (`finance-desk.tsx:748`); no blocked-sale explanation or release path in the UI |
| 5 | Borrowing base and headroom visible before pledge or draw | unmet | Not in `FinanceView` (`src/_elysia/app/src/protocol.ts:610`) or any desk |
| 6 | Every blocked sale names the lien and offers release | unmet | Engine names `pay_off_lien` (`tests/collateral-receipt.test.ts:103`); the UI shows only code text via `explainCode` (`src/_astro/src/game/language.ts:32`) |
| 7 | Covenant tests show current value, limit, status, remedy plainly | partial | Threshold/actual/status/days left (`finance-desk.tsx:770`); no remedy text |
| 8 | Pledge or release posts once, with a receipt | partial | Engine persists settlement receipts (`tests/collateral-receipt.test.ts:167`); journal receipt is generic (`journal-panel.tsx:157`), no pledge receipt |
| 9 | AI cockpit replays pledge and release without changing farm | partial | `RunDetail.tsx:33` replay/transcript only |
Notes: Collateral is readable and engine-gated, but the borrowing base, release path and pledge receipt are missing.

## finance-08-flower-enterprise-budget.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Florist action (`action-catalog.ts:685`), market records and the new FinanceDesk flower-enterprise budget card (`finance-desk.tsx#Flower enterprise`) |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no cut/grade/sell preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; inbox `history-desk.tsx:191` |
| 4 | Explain gross bunch revenue vs net margin | partial | The FinanceDesk flower card shows revenue, cost and margin (the bridge) from `desks.flowerEnterprise`; per-line cost attribution is not itemized |
| 5 | Every cost traces to a ledger line or lost-revenue explanation | unmet | No cost stack exists |
| 6 | Demand headroom visible before committing to a cut | partial | `desks.flowerEnterprise` now carries settled bunches, demand cap and headroom (`protocol.ts#FlowerEnterpriseView`); the card shows settled vs cap, headroom is projected but not yet rendered |
| 7 | Cull never first-grade revenue; unsold bunches show cost | partial | Engine culls unsold supply and keys settlement (`tests/flower-demand.test.ts:112`); no grade/cull board |
| 8 | Cooler and grading assets count once in NAV | partial | Cooler is a real asset (`tests/flower-cooler.test.ts:152`); only a NAV chip (`finance-desk.tsx:353`), no assets panel or NAV label |
| 9 | AI cockpit replays cut-to-sale and margin bridge | partial | `RunDetail.tsx:33` replay/transcript only; no margin bridge |
Notes: Flower economics are engine-tested, but the enterprise card, demand meter and margin bridge are absent from the UI.

## finance-09-warehouse-receipt.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Storage desk lots (`storage-desk.tsx:202`) plus specialist receipt/pledge tools; no guided chain |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no pledge preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; storage records (`storage-desk.tsx:337`) |
| 4 | Explain storing, receipting, pledging and selling | partial | Storage lots and records are listed; no status chain distinguishing the four states |
| 5 | Borrowing advance shown before pledge is confirmed | unmet | No pledge preview; `pledge_collateral` is a plain form action (`action-catalog.ts:727`) |
| 6 | Every blocked sale names the lien and release action | unmet | Engine names `pay_off_lien` (`tests/collateral-receipt.test.ts:103`); UI shows code text only |
| 7 | Payoff and release post once, sale reopens visibly | partial | `pay_off_lien`/`release_lien` tools (`src/farmbench/tools/registry/finance-credit.ts:955`, `:863`); no lot badge or visible reopen |
| 8 | NAV counts stored grain once and removes it on sale | partial | NAV chip (`finance-desk.tsx:353`) and `get_nav_breakdown` action (`action-catalog.ts:553`); no lot-level NAV or reconcile note |
| 9 | AI cockpit follows one lot receipt to sale | partial | `RunDetail.tsx:33` transcript/replay only |
Notes: The engine receipt/pledge/release chain is tested, but the UI never shows a lot changing state.

## finance-10-emergency-microloan.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `request_emergency_micro` is a specialist action; no distress card or guided draw |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no draw sheet or cash-after preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; deadline list `finance-desk.tsx:558` |
| 4 | Explain why a 10-day charge is not a 10-day interest rate | unmet | No annual-equivalent surface anywhere |
| 5 | Annual equivalent and due day before the draw | unmet | Tool description only ("flat 8% period charge", `src/farmbench/tools/registry/finance.ts:512`); due day appears after the draw in deadlines |
| 6 | Solvent farm cannot draw; no second open loan | partial | Engine cap/guards (`tests/unit/engine/finance-night-wiring.test.ts:84`); UI shows plain error text via `explainCode` (`language.ts:32`) |
| 7 | Interest posts once per period, not per day | partial | Engine Night accrual once at the period boundary (`tests/unit/engine/finance-night-wiring.test.ts:112`); not shown in the UI |
| 8 | Missed due day produces specific, recoverable default | partial | Deadline chip only (`finance-desk.tsx:558`); no default receipt or recovery path |
| 9 | AI cockpit replays draw, charges and repayment | partial | `RunDetail.tsx:33` replay/transcript only |
Notes: The engine loan works and is tested; the distress trigger, annual equivalent and loan card are missing.

## finance-11-government-direct-credit.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `request_credit`/`record_credit_denial` specialist actions (`src/farmbench/tools/registry/finance-credit.ts:156`, `:704`); no credit card |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no application review step |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; application records in `programs-desk.tsx:69` |
| 4 | Explain why the guaranteed product needs a commercial denial | partial | Denial tool description only; no denial-gate card |
| 5 | Farm plan and cash-flow evidence visible, editable, persisted | unmet | `DeskViews.farmPlan` is declared (`src/_elysia/app/src/protocol.ts:934`) but never rendered; plan is free-form tool arguments |
| 6 | Decision and funds dates shown before commit | unmet | Not projected in `FinanceView` (`src/_elysia/app/src/protocol.ts:610`) or any desk |
| 7 | Exactly one disbursement and one debt record | partial | Engine settlement/cutoff rules (`tests/credit-authority.test.ts:152`); no timeline or debt card |
| 8 | Forged denial or duplicate application cannot mint cash | partial | Engine refusal tests (`tests/credit-authority.test.ts:176`); duplicate error is plain text with no link to the existing application |
| 9 | AI cockpit follows one application denial to repayment | partial | `RunDetail.tsx:33` replay/transcript only |
Notes: Credit tools exist and are authority-tested, but the denial gate, persisted plan and timeline are not in the UI.

## finance-13-coop-capital-call-and-default.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Co-op tools, call deadlines (`finance-desk.tsx:558`) and patronage slice (`market-desk.tsx:526`); no Co-op card |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no pay/defer/default comparison |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; `history-desk.tsx:191` |
| 4 | Explain capital call vs loan | partial | Call deadline shows kind/amount/days (`finance-desk.tsx:60`); no explanation card |
| 5 | Call amount, due day, remaining deferrals always visible | partial | Amount and days in the deadline line; deferral count is not in `TurnContext` even though the engine publishes it (`tests/coop-call.test.ts:186`) |
| 6 | Deferral is bounded, with count and new due day | partial | `schedule_coop_capital_call` tool (`src/farmbench/tools/registry/finance.ts:2173`) and engine tests (`tests/coop-call.test.ts:63`); the form is raw and shows no new due day |
| 7 | Default shows write-down, standing hit and debt in one receipt | partial | `record_coop_failure` tool (`src/farmbench/tools/registry/finance.ts:2278`); outcome appears as notice text, not a receipt |
| 8 | One call per year; no double pay or defer | partial | Repeated call id posts nothing (`tests/unit/engine/enh-coop-capital-calls.test.ts:83`); no UI closed-call state or guard |
| 9 | Year-end call has a safe settlement path | partial | Engine wraps deferral into the next crop year (`tests/coop-call.test.ts:157`); no year-boundary warning in the UI |
| 10 | AI cockpit follows the call issue to settlement | partial | `RunDetail.tsx:33` replay/transcript only |
Notes: Call notices reach the deadline wall and the engine is bounded, but there is no Co-op card, comparison or receipt.

## land-01-home-place-40.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Land desk with Guided renewal (`land-desk.tsx:238`); buy/sell stay specialist forms |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Lease renewal wizard preview (`lease-renewal-wizard.tsx:91`); buy/sell use the generic `action-dialog.tsx:101` review |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; `history-desk.tsx:191` |
| 4 | Explain leased vs owned and where each appears in net worth | partial | Tenure column (`land-desk.tsx:415`) and leased/owned stat (`land-desk.tsx:240`); no net-worth attribution |
| 5 | Lease calendar shows notice day and installments before they arrive | partial | Lease files show notice/term-end badges (`land-desk.tsx:471`) and deadlines (`land-desk.tsx:626`); no installment calendar |
| 6 | Missing notice day has visible consequence and next step | partial | `lease-plan.ts:170` warns when a deadline passed; no consequence or next-step action |
| 7 | Renegotiation request shows deadline and outcome | partial | Renewal wizard preview lines/warnings (`lease-renewal-wizard.tsx:91`); no outcome receipt |
| 8 | Soil, history, zones, drainage visible and change after field work | partial | Land hints (`land-desk.tsx:91`), crop rotation hints (`crop-desk.tsx:748`), drainage (`water-desk.tsx:273`); no change-after-work view |
| 9 | Buy and sell quotes show all costs and post once | partial | Auction opening bid/reserve (`land-desk.tsx:563`) and `buy_land`/`sell_land` tools; no cost breakdown |
| 10 | Rejections specific and non-destructive | partial | Engine refusal messages surface as code text via `explainCode` (`language.ts:32`); no structured next step |
Notes: Parcel, lease, easement and auction boards are real; the lease calendar and buy/sell cost previews are missing.

## land-02-river-bottom-80.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Land and water desks plus specialist tile/flood tools; no guided river-bottom flow |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no tile or auction cost preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157`; `history-desk.tsx:191` |
| 4 | Explain why the river bottom is best and riskiest | partial | Drainage facts (`water-desk.tsx:273`) and flood hints; no risk explanation |
| 5 | Flood risk, drainage capacity, outlet condition before planting | partial | Outlet blocked flag (`water-desk.tsx:861`) and drainage assets (`water-desk.tsx:350`); no flood-risk summary |
| 6 | Storm damage produces an actionable repair | partial | Repair actions surface as quick actions (`water-desk.tsx:370`) and alerts reach the journal; no storm-damage receipt |
| 7 | Tile installation and repair visibly change water state | partial | `install_tile` (`src/farmbench/tools/registry/field-work.ts:1381`), `repair_tile` (`src/farmbench/tools/registry/infrastructure.ts:1002`) and drainage records (`water-desk.tsx:355`); no before/after view |
| 8 | Zones and crop history visible and persist | partial | Crop rotation hints (`crop-desk.tsx:748`); engine zone history (`tests/field-history.test.ts:225`); no zone history UI |
| 9 | Auction bids, purchase and sale show all costs and settle once | partial | Auction table (`land-desk.tsx:563`); no cost breakdown or settlement receipt |
| 10 | Rejections specific and non-destructive | partial | `explainCode` generic text (`language.ts:32`) |
Notes: Water state and drainage are well surfaced; flood risk, repair outcomes and cost previews are not.

## land-03-hill-quarter-160.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Land/field/crop desks with soil actions; no guided improvement flow |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no improvement cost/effect preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Name main soil limits and cheapest way to address one | partial | Soil hints (`land-desk.tsx:96`) and `soil_test`/`apply_lime`/`apply_soil_amendment` (`action-catalog.ts:130`-`:155`); no cost comparison |
| 5 | Improvement options show cost, expected effect and lag | partial | Generic forms; no effect or lag preview |
| 6 | Erosion exposure visible with actionable alert after rain | partial | Alerts reach the journal (`journal-panel.tsx:53`); no erosion-specific panel |
| 7 | Soil, crop history and zones persist | partial | Rotation hints (`crop-desk.tsx:748`); engine `tests/field-history.test.ts` |
| 8 | Lower soil class explained in rent and value | partial | Rent/acre column (`land-desk.tsx:422`); no class explanation |
| 9 | Buy, sell and improvement costs settle once | partial | Engine ledger invariants; generic journal receipt |
| 10 | Rejections specific and non-destructive | partial | `explainCode` generic text (`language.ts:32`) |
Notes: Soil records and actions are reachable; there is no improvement planner or erosion surface.

## land-04-irrigated-120.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Water desk plus guided irrigation (`water-desk.tsx:423`); purchase/sale stay specialist |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Irrigation wizard preview (`irrigation-pass-wizard.tsx:275`); buy/sale generic |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Explain why A+ irrigated ground costs more | partial | Parcel table and water rights (`water-desk.tsx:175`); no comparison explanation |
| 5 | Water right, status and next step before irrigation | partial | Water right lines with limit/used/remaining (`water-desk.tsx:175`) and guided irrigation; no right-specific next step |
| 6 | Irrigation tied to growth stage, moisture, weather, water use | partial | Irrigation wizard (`irrigation-pass-wizard.tsx:275`), field moisture metrics (`field-desk.tsx:72`) and weather card (`play/weather-card.tsx`); water use not shown per pass |
| 7 | Winterisation deadline visible; missing it has consequence | partial | Winterisation card with deadline (`water-desk.tsx:780`) and burst-pipe consequence (`water-desk.tsx:447`) |
| 8 | Burst pipe is an actionable repair | met | Burst banner plus repair button (`water-desk.tsx:447`-`:459`) |
| 9 | Purchase, sale and water costs settle once | partial | Engine ledger invariants; generic receipts |
| 10 | Rejections specific and non-destructive | partial | `explainCode` generic text (`language.ts:32`) |
Notes: This is the strongest land report - water rights, winterisation and burst repair are real - but cost previews and settlement views are missing.

## land-05-crp-ready-strip-35.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `enroll_crp` is a specialist action (`src/farmbench/tools/registry/leases.ts:2137`); easement board (`land-desk.tsx:492`) |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no enrollment preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Eligibility, filing deadline and payment estimate before committing | partial | Easement table and deadlines (`land-desk.tsx:626`); no eligibility or payment-estimate card |
| 5 | Early exit shows clawback before confirmation | partial | Engine CRP breach clawback (`tests/lease-settlement.test.ts:154`); no UI preview |
| 6 | Duplicate enrollment refused with plain reason and link | partial | Engine error text; records list ids only (`records-dialog.tsx:76`) |
| 7 | Annual payment in inbox, journal, ledger; NAV once | partial | Generic inbox/receipt (`journal-panel.tsx:157`) and NAV chip (`finance-desk.tsx:353`); no reconciliation |
| 8 | Selling strip removes NAV once; strip farmable after term | partial | Engine land sale tests (`tests/unit/land-fixes-tenure.test.ts:28`); no UI |
Notes: Enrollment is engine-gated and test-covered, but no CRP-specific card or preview exists.

## land-06-dads-place-240.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Auction board (`land-desk.tsx:563`) and `bid-land`/`sell-land` actions; no guided purchase |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Total price, closing costs, down payment, monthly before commit | partial | Opening bid/reserve only (`land-plan.ts:239`); no closing/down/monthly breakdown |
| 5 | Rent-vs-own comparison understandable without math | unmet | No comparison surface |
| 6 | Auction shows reserve and rival bids; walking away first-class | partial | Reserve shown (`land-desk.tsx:613`); no rival/current bid; cancel is just closing the dialog |
| 7 | Purchase posts cash, mortgage and NAV once, in the journal | partial | Engine financing tests (`tests/unit/engine/enh-land-finance.test.ts:38`, `:80`); journal receipt is generic |
| 8 | Lien-blocked sale and under-reserve bid show next step | partial | Engine refusal codes via `explainCode` (`language.ts:32`); no structured next step |
Notes: Auction lots are visible, but the purchase economics and bid feedback are missing.

## land-07-field-zones.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Field desk and read-only zone tools (`get_management_zones`, `src/farmbench/tools/registry/advanced-systems.ts:2585`); no zone editor |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Zone count and acre total validated before saving | unmet | No zone-save UI; only `get_management_zones`/`get_zone_detail` (`observability.ts:1187`) |
| 5 | Zone-scoped order never becomes whole-field without choice | partial | Field targets only (`action-catalog.ts:749`); no zone target, so no scope choice exists |
| 6 | Blocked zone spray names reason and next valid date or zone | partial | Engine refusal text via `explainCode` (`language.ts:32`); no zone/date suggestion |
| 7 | Field rollup names any lagging zone | unmet | No rollup UI |
| 8 | Zone histories survive; board keyboard/screen-reader readable | partial | Engine zone invariants (`tests/field-history.test.ts:225`); field desk uses accessible lists (`field-desk.tsx:141`), no zone history display |
Notes: Zones exist in engine and read tools, but there is no zone editing, scoping or rollup surface.

## land-08-field-rotation-history.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Crop desk rotation panel (`crop-desk.tsx:748`) and rotation hints (`crop-desk.tsx:816`) |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Last four crops visible without a report | met | `desks.crop.fieldHistory` projects the last four seasons per field and the crop desk renders them as a strip (`crop-desk.tsx#Field conditions`, `crop-plan.ts#fieldHistoryRow`) |
| 5 | Continuous-corn penalty and legume release explained before planting | partial | The crop desk now shows the engine rotation verdict with its penalty factor and reasons (`desks.crop.fieldHistory[].rotation` from `rotationAcceptance`); legume N release is still only a hint |
| 6 | Missing history year gives gentle warning, not crash | partial | Hint simply returns undefined when no predecessor (`crop-plan.ts:190`); no warning |
| 7 | Per-zone history visible without losing field view | unmet | No zone history UI |
| 8 | Same rotation twice shows a consistent story | partial | Engine zone-series invariants (`tests/field-history.test.ts:225`); no UI comparison |
Notes: The crop desk gives a useful single-predecessor hint, but the four-year and per-zone history views are missing.

## land-09-flower-field-zones.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Field/market desks and flower tools; no flower-zone surface |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Each zone shows its own cut counter; parity rule explained | unmet | No cut-counter UI |
| 5 | Flower lots counted in bunches and stems, never bushels | partial | Lots display the engine unit (`market-depth.tsx:111`); no flower-specific unit handling |
| 6 | Lot ID shows zone and cut; cull cannot be sold as another zone's grade A | unmet | No lot zone/cut display; engine keying only (`tests/flower-demand.test.ts:112`, `tests/cut-hours.test.ts`) |
| 7 | Lagging zone stays visible; rain/frost/heat refusal offers next step | partial | Field rows list zones (`field-desk.tsx:12`); refusals are generic code text (`language.ts:32`) |
Notes: Flower zone accounting is engine-side only; the UI shows no cut counters, parity rule or zone-tagged lots.

## land-10-conservation-easement.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Easement board (`land-desk.tsx:492`) and `land-enterprise` action (`action-catalog.ts:699`); no guided enrollment |
| 2 | Expensive/irreversible action has preview + confirmation | partial | Generic `action-dialog.tsx:101` review; no enrollment/exit preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx:157` |
| 4 | Enrolled acres disappear from planting and harvest choices | partial | Engine gate `tests/land-enterprise-gates.test.ts:60`; field targets are not filtered by enrollment (`action-catalog.ts:749`) |
| 5 | Annual payment preview and clawback before signing/exiting | partial | Easement obligations shown (`land-desk.tsx:72` via `land-plan.ts:124`); no payment preview or clawback |
| 6 | Duties listed with deadlines and a way to complete them | partial | Obligation badges (`land-desk.tsx:492`) and deadlines (`land-desk.tsx:626`); no completion action |
| 7 | Payment posts once and appears in inbox and ledger | partial | Generic inbox/receipt (`journal-panel.tsx:157`); engine posting |
| 8 | Early exit restores acres and debits the published share once | partial | Engine conservation/lease settlement tests (`tests/land-enterprise-gates.test.ts`, `tests/lease-settlement.test.ts`); no UI |
Notes: Easement records and obligations are listed, but enrollment economics, clawback and exit are not surfaced.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`): capacity ownership split; lien release card; position book; lender/tax cards.
- **Still open:**
  - all 22 sub-reports remain open (22 in-progress); the walkthrough's own tables count 28 met, 145 partial and 25 unmet criteria.
  - The Money desk reads the line and exposes covenants/collateral, but draws and repayments stay generic tool forms with no cost preview.
  - The desk reads reported loan terms, but schedules, payment flow and refinance economics are missing.
  - The claim wizard is real and honest about estimates; policy buying, deadline triage and settlement math are missing.
  - Positions are readable, but the decision, expiry and block paths have no UI.
  - Margin risk is flagged, but the call economics and consequences are not surfaced.
  - Collateral is readable and engine-gated, but the borrowing base, release path and pledge receipt are missing.
  - ...and 16 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
