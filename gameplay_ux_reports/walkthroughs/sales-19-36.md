# Verification walkthrough - sales reports 19-36

Evidence work only: each report's acceptance checkboxes were checked against the code and tests in this repo.
`met` requires a cited file path or test; `partial` names what is missing; `unmet` means nothing exists.
Frontend paths are under `src/_astro/src` unless written in full. No app was run and no test suite was executed.

## 19-egg-shell-quality-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided `Collect products` and `Sell product` exist (`game/action-catalog.ts:212`, `:311`); no egg grading, premium, housing or breaker flow. |
| 2 | Expensive action has preview and confirmation | met | Details → Review → Do it wizard (`components/game/action-dialog.tsx:102`); every available tool is reachable as a Guided specialist (`game/action-catalog.ts:707`). |
| 3 | Result visible and inspectable | partial | Inbox prose (`components/game/journal-panel.tsx:204`) and last-turn receipt (`:137`); no egg statement detail or link back to the flock. |
| 4 | Egg room shows grade counts, defects, value | unmet | No egg room; Holdings aggregates inventory by product (`components/play/holdings-card.tsx:119`); no grade/defect counts. |
| 5 | Every premium/discount is a named statement line | unmet | Only one combined `Grade / standing haircut` line (`game/sale-estimate.ts:29`); no premium lines. |
| 6 | Guide compliance shows met, missing, pays | unmet | No housing guide component; only housing capacity is shown (`game/view-model.ts:100`). |
| 7 | Range/housing premium only if applied | unmet | No premium is displayed at all, so applied versus unapplied cannot be checked. |
| 8 | Quality drop names cause and next action | partial | Poultry shell-quality alert names the cause and price effect (`src/farmbench/engine/poultry.ts:799`) and appears in the alerts tab (`journal-panel.tsx:249`); no next action. |
| 9 | Same seed, same production/grades/prices | met | Seeded determinism is a core contract (`lat.md/simulation.md#Determinism`) with same-seed replay tests (`tests/unit/consequence-single-mode-determinism.test.ts:36`). |
Notes: engine models shell quality and egg pricing; the dashboard shows none of it beyond a generic collect/sell.

## 20-honey-grade-buyer-bands-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided `Sell product` plus `GrainSaleWizard` (`components/game/grain-sale-wizard.tsx`); no honey grade, buyer capacity or split flow. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`; specialist fallback for all tools (`game/action-catalog.ts:707`). |
| 3 | Result visible and inspectable | partial | Inbox prose only (`journal-panel.tsx:204`); no honey receipt. |
| 4 | Honey lot shows grade, reason, price band | unmet | `honeyGrade` sits in the unrendered `credentials` slice (`src/_elysia/app/src/protocol.ts:783`; `src/farmbench/engine/observe.ts:1738`); Market inventory is product/qty/value only (`components/game/market-desk.tsx:428`). |
| 5 | Buyer board shows band, capacity, premium | partial | `BuyerBoard` shows band/score/multiplier and elevator booked/capacity (`components/game/market-depth.tsx:256`, `:321`); no honey buyer capacity or premium. |
| 6 | Quoted net equals cash posted | partial | Engine settles at the canonical quote (`tests/unit/engine/enh-price-authority.test.ts:101`; `tests/unit/anti-mint.test.ts:61`); no honey receipt in the UI. |
| 7 | Premium shown appears as receipt line, or not shown | partial | Buyer multiplier is shown as `×1.05` (`market-depth.tsx:262`); no receipt premium line exists. |
| 8 | Over-capacity sale blocked with split suggestion | partial | Elevator overbook is refused with `SLOT_FULL` and a next day (`tests/unit/contractmarket-fixes-elevator-slots.test.ts:88`); no split suggestion and no honey capacity. |
| 9 | Split lot produces receipts that add up | partial | Manual can stage several sell calls (`islands/PlayScreen.tsx:838`); no per-buyer receipts or running total. |
| 10 | Standing from real sales, visible on buyer card | partial | Standing changes from real sales (`tests/unit/contractmarket-fixes-buyer-standing.test.ts:44`); board shows the band but no change/delta. |
| 11 | Player cannot type a price | partial | Caller price args are ignored (`src/farmbench/engine/markets.ts:221`; `enh-price-authority.test.ts:82`) and `sell_product` says so (`src/farmbench/tools/registry/markets.ts:902`); the form still renders declared price fields without a lock (`action-dialog.tsx:279`). |
Notes: honey grade/buyer bands are engine truth inside `sales.credentials`; no dedicated honey surface renders them.

## 21-wool-fish-carcass-grading-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `Sell product` Guided action (`action-catalog.ts:311`) and sale wizard; `shear_wool`/`sell_fish` only as humanized specialist entries (`:707`); no processor flow. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no lot link. |
| 4 | Every shelf product is actually sellable | partial | No shelf; aggregated products in Holdings (`holdings-card.tsx:119`) and saleable lots with a Sell button (`market-depth.tsx:87`); unsellable products still appear. |
| 5 | Grade and dressing yield on lot, quote, receipt | partial | Grade on lot table and wizard (`market-depth.tsx:102`; `grain-sale-wizard.tsx:114`); dressing yield is nowhere. |
| 6 | Receipt net equals processor ticket total | partial | Settlement desk reconciles ticket net vs posted (`components/game/settlement-desk.tsx:425`; `game/ticket-reconcile.ts:40`; `tests/unit/contractmarket-fixes-settlement-ticket.test.ts:63`); no processor ticket. |
| 7 | Processor rejection visible, explained, keeps lot | partial | Engine refusals keep the lot (`contractmarket-fixes-settlement-ticket.test.ts:148`); UI shows toast/inbox reason and the lot in Holdings; no processor card or retry path. |
| 8 | Dockage/yield loss reduces posted amount | partial | Grade discount reduces the quote (`tests/unit/engine/finaleng-grade-discounts.test.ts:26`; `game/lot-quality.ts`); processor yield loss is not displayed. |
| 9 | Unit consistent through the flow | partial | Lot and wizard carry the unit (`market-depth.tsx:99`; `grain-sale-wizard.tsx:111`); no ticket to carry it to settlement. |
| 10 | Compare same product across buyers | partial | `buyerComparison` ranks per-buyer net and is tested (`game/lot-quality.ts:290`; `tests/lot-quality.test.ts:146`), but `MarketDesk` renders `BuyerBoard` without a lot (`market-desk.tsx:482`), so it never appears. |
Notes: wool/fish lots are real saleable lots (engine `tests/unit/engine/enh-sheep-shear.test.ts:67`), but no animal-products shelf or processor ticket exists.

## 22-stone-bruise-rock-ingestion-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided Scout/Harvest (`action-catalog.ts:83`, `:102`); no protection toggles or strike/repair card. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no links to field, lot or machine. |
| 4 | Stone risk visible and explained in one sentence | partial | Raw `stoneLoad`/`stoneBruiseRiskPct` etc. are in field observation (`src/farmbench/engine/observe.ts:860`) and surface as live record metrics (`game/record-context.ts:52`; `field-desk.tsx:176`); no badge, plain sentence or map tint (`view-model.ts:57`). |
| 5 | Harvest preview shows bruise dockage and strike risk | partial | Review step previews engine dry-run details (`action-dialog.tsx:102`); no bruise or strike lines (`components/play/preview-results.tsx` shows primitives). |
| 6 | Receipt bruise dockage equals preview | unmet | No bruise preview or receipt line; `SaleableLotView` carries no bruise score (`protocol.ts:625`). |
| 7 | Rock strike costs real repair/downtime, blocks orders | partial | Engine bills damage plus downtime and honours a rock trap (`src/farmbench/engine/crop-completion-harvest.ts:251`; `harvest.ts:500`; `tests/unit/engine/crop-protection-harvest-settlement.test.ts:252`); no strike card and work orders are not joined to downtime. |
| 8 | Mitigation shows cost and expected reduction | partial | Scout preview is generic (`action-dialog.tsx`); no rock-trap, slow-pass or operator mitigation verbs (`action-catalog.ts:83`). |
| 9 | Always see which field and machine caused a loss | partial | Ids appear in inbox text and machine condition in Holdings (`holdings-card.tsx:64`); no links from the entry (`journal-panel.tsx:204`). |
Notes: stone load, bruise dockage and rock ingestion are engine-real; only raw metrics leak through the generic record page.

## 23-certification-premium-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `ProgramApplicationWizard` plus `CertificationDesk` cover apply/records (`components/game/certification-desk.tsx:184`); no transition, audit or certified-sale flow. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`; application wizard has its own Review stage (`program-application-wizard.tsx:85`). |
| 3 | Result visible and inspectable | partial | Desk records and inbox prose (`certification-desk.tsx:220`; `journal-panel.tsx:204`); no structured audit report. |
| 4 | Apply, transition, audit, sell certified | partial | Guided application exists; transition/audit outcome/certified sale surfaces do not. |
| 5 | Premium on quote only while active | unmet | No certification premium line on any sale quote (`game/sale-estimate.ts:29`; `market-depth.tsx` lot table). |
| 6 | Failed audit revokes and removes premium | partial | Engine drops the premium and suspends after a caught claim (`tests/unit/engine/markets-certification-contracts.test.ts:188`); the desk shows status fields (`certification-desk.tsx:228`) but no revocation event or next-sale removal. |
| 7 | Premium channels closed after revocation | partial | Engine channel gate requires certification (`markets-certification-contracts.test.ts:235`); `MarketDesk` has no channel rows and no open/closed state (`market-desk.tsx`). |
| 8 | Transitional product labelled | unmet | No transitional label anywhere; status is only a record field. |
| 9 | Audit dialog warns failure may revoke | unmet | No audit dialog; the application form carries no revocation warning. |
| 10 | Every audit finding points to a fix | partial | Pre-application checklist is built from evidence fields with warnings (`game/program-plan.ts:112`; `tests/program-plan.test.ts:129`); no audit finding list exists. |
Notes: the certification desk is a records browser plus guided application; audit, revocation display and premium-on-sale are missing.

## 24-welfare-premium-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided feed/water/treat/collect (`action-catalog.ts:214`) and herd page (`animals-desk.tsx:513`); no score or band. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no welfare receipt. |
| 4 | Score, 65/50 thresholds, band in plain language | unmet | Welfare is a nested herd field (`src/farmbench/engine/observe.ts:1073`) not rendered: Holdings shows species/head (`holdings-card.tsx:47`), herd sections omit welfare (`game/herd-plan.ts:18`), live metrics only show top-level scalars (`record-context.ts:52`). |
| 5 | Care actions show cost and expected score change | partial | Care actions exist; the care wizard shows no cost or expected gain (`animal-care-wizard.tsx:66`; `game/season-plan.ts:111`); the engine preview may return cost details (`action-dialog.tsx:217`). |
| 6 | Premium/penalty band on preview and receipt | unmet | No welfare line; the multiplier is applied silently in the sale price (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1009`, `:1163`). |
| 7 | Below-minimum animal cannot be delivered, block explains | partial | Engine welfare floor at delivery/processing (`src/farmbench/engine/livestock-processing.ts:481`, `:910`; `tests/unit/w2-processing.test.ts:188`); UI shows only the tool error, with no herd chip or hold option. |
| 8 | Processor acceptance shown before sending | unmet | `get_processor_queue` exists as a tool (`src/farmbench/tools/registry/markets.ts`) but no acceptance view is projected or rendered. |
| 9 | Top positive/negative factors inspectable | unmet | `get_welfare_report` is never projected; factors are not shown. |
Notes: welfare score, bands, floor and multiplier are engine-real; the UI renders none of them.

## 25-identity-preserved-settlement-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Specialty tools exist as specialist Guided forms (`action-catalog.ts:707`); no gate checklist. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no settlement receipt. |
| 4 | Every gate, requirement and value before signing | partial | `get_specialty_terms` is readable in Manual; no gate rows are rendered anywhere, and the IP credential slice is unrendered (`protocol.ts:783`). |
| 5 | Each gate blocks premium, reason shown | partial | Engine blocks premium on a failing contract (`tests/unit/engine/ip-identity-state-gates.test.ts:247`); reasons appear only as tool text. |
| 6 | Premium cap displayed and enforced in preview | partial | Cap is enforced engine-side; the Market desk settlement preview is a gross estimate only (`market-desk.tsx:569`). |
| 7 | Failed gate gives discount/rejection, never full premium | partial | Engine refuses (same test); the receipt is inbox text (`journal-panel.tsx:204`). |
| 8 | Receipt explains which gate set the price | unmet | No settlement receipt with gate attribution. |
| 9 | Cleanout needs logged hours; 0/0 shown missing | partial | Evidence is state-derived (`ip-identity-state-gates.test.ts:220`); no UI displays 0/0 as missing. |
| 10 | Fix a red gate and watch it turn green | unmet | No gate rows exist to fix or watch. |
Notes: IP gates and premium are enforced by the engine; the UI has no gate surface and never shows a premium.

## 26-traceability-chain-audit-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Chain tools only as specialist Guided forms (`action-catalog.ts:707`); no traceability card or timeline. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no link to lot or report. |
| 4 | Every saleable lot shows openable chain status | partial | Quality detail shows `Traceability: incomplete` or the provenance lot (`game/lot-quality.ts:180`); lineage is only in raw observation (`src/_elysia/app/src/sessions/observation.ts:1964`) and cannot be opened. |
| 5 | Custody gap lists what, where, when | unmet | No chain/lineage view in the UI. |
| 6 | Repair gap and re-audit in the flow | partial | `record_chain_audit`/`get_chain_audit` tools exist; no guided repair-and-re-audit flow. |
| 7 | Audit report actionable with fix links | partial | Audit result is inbox text; no finding list with fixes. |
| 8 | Complete chain visibly changes acceptance/price | partial | Engine enforces provenance at sale outlets (`tests/sale-lineage.test.ts:100`); the lot view just flags traceability, with no acceptance or price comparison. |
| 9 | Residue outcome shows lineage effect | partial | Withdrawal follows the source herd (`sale-lineage.test.ts:163`) and PHI shows on lots; no residue-to-lineage explanation. |
| 10 | Rejected lot keeps report and offers next action | partial | Lot stays in Holdings with error text; no report view and only generic tools as next action. |
Notes: lineage and chain audits are engine data; the client shows only a one-line traceability flag.

## 27-buyer-reputation-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Buyer board, settlement buyer board and Market records exist; no buyer directory or card. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no buyer/receivable link. |
| 4 | Buyer card shows score/band and meaning | partial | `BuyerBoard` shows band and score (`market-depth.tsx:256`); no plain-language meaning, no buyer card (blacklist is a name list at `:455`). |
| 5 | Sale preview shows reputation adjustment separately | partial | Buyer comparison table shows relative multiplier (`market-depth.tsx:268`) but is not wired with a lot (`market-desk.tsx:482`); sale estimate has one combined haircut line (`sale-estimate.ts:29`). |
| 6 | Default reduces or delays collection, both visible | partial | Engine haircut/delay/recovery exist (`tests/unit/engine/markets-lien-buyer-default.test.ts`; `markets-certification-contracts.test.ts:336`); UI shows only default marker strings (`market-depth.tsx:460`) with no amounts or delay. |
| 7 | Defaulted buyer blacklisted and dropped from offers | partial | Blacklist list is shown and the engine blocks new contracts (`markets-certification-contracts.test.ts:336`); no marker on a buyer entity. |
| 8 | Blacklist reason and date inspectable | unmet | `blacklistedBuyers`/`blacklisted` are plain string lists (`protocol.ts:786`, `:812`) with no date or reason. |
| 9 | Terms comparable side by side | partial | Band/score/multiplier rows are side by side (`market-depth.tsx:256`); payment days, on-time rate and terms are not projected. |
| 10 | Never offered a blacklisted buyer without explanation | partial | Blacklist names appear in the marketing signals; the sale wizard's counterparty list shows no blacklist status (`grain-sale-wizard.tsx:151`). |
Notes: standing and default enforcement are engine-real; the UI has a standing list, not a buyer directory or receivable surface.

## 28-nav-forced-liquidation-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | HUD NAV and asset-sale tools exist; no bucket or liquidation flow. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no bucket delta. |
| 4 | Net worth always visible in Guided, updates | met | `farmHeaderLines` prints NAV from context (`game/view-model.ts:158`), the HUD renders it (`farm-summary.tsx:78`), and the context refreshes each turn. |
| 5 | Each bucket shows book, liquidation, haircut | unmet | `FinanceView` has only cash/debt/operating line/NAV (`protocol.ts:607`); RunDetail shows a book-value terminal breakdown only (`islands/RunDetail.tsx:190`) with no liquidation or haircut. |
| 6 | Sale moves value bucket→cash, total changes by realized difference | partial | Engine NAV residual is shown in the integrity desk (`integrity-desk.tsx:278`; `tests/integrity-plan.test.ts:20`); no per-bucket before/after view. |
| 7 | Liquidation simulator labelled estimate | unmet | No simulator component or projection. |
| 8 | Season outcomes show rank and realized basis | partial | Runs page shows outcome and NAV (`islands/RunsScreen.tsx:112`), RunDetail shows opening/terminal breakdown (`RunDetail.tsx:190`); rank band is absent and `navBasis` (`protocol.ts:137`) is unrendered, outside Guided. |
| 9 | Debt visible with due dates and consequences | partial | HUD shows debt (`farm-summary.tsx`), deadlines tab shows kind/days/amount (`journal-panel.tsx:267`); no consequences. |
| 10 | Shortfall gives ranked recovery options | unmet | No ranked recovery surface. |
Notes: NAV is honest and always on screen, but there is no balance sheet, liquidation view or season results card inside Guided.

## 29-spot-sale-anti-mint-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided `Sell grain at spot` (`action-catalog.ts:332`) and sale wizard; no spot board or locked quote panel. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no ledger reconciliation. |
| 4 | Spot sale form has no editable price field | partial | Caller prices are ignored (`src/farmbench/engine/markets.ts:221`; `tests/unit/anti-mint.test.ts:61`; `enh-price-authority.test.ts:101`), but the form still renders declared price fields with no lock (`action-dialog.tsx:279`). |
| 5 | Live bid, day stamp and unit before selling | met | Lot table shows quantity+unit, grade and net/unit (`market-depth.tsx:96`) and quality detail shows `Quote as of day N` (`game/lot-quality.ts:198`). |
| 6 | Preview gross/friction/net matches receipt net | partial | Sale ticket shows base price, haircut and net quote (`game/sale-estimate.ts:21`; `grain-sale-wizard.tsx:75`); no friction line and the receipt is inbox text. |
| 7 | Cash +receipt net, inventory −quantity | partial | Engine invariants prove it (`anti-mint.test.ts:61`; `contractmarket-fixes-settlement-ticket.test.ts:63`); no before/after ledger view (cash badge and Holdings totals are separate). |
| 8 | Stale bid flagged and refreshable | unmet | Quote day is shown but nothing flags staleness and there is no refresh action (`lot-quality.ts:198`). |
| 9 | Incompatible unit redirected, not mispriced | partial | Engine redirect exists (`src/farmbench/tools/registry/market-sale-redirect.ts:35`); the UI does not surface it. |
| 10 | Failed sale keeps lot with clear reason | met | Engine refusal leaves state unchanged (`contractmarket-fixes-settlement-ticket.test.ts:148`) and the UI shows the error while the lot stays in Holdings. |
Notes: the anti-mint engine promise holds; the UI lacks a locked quote, ledger reconciliation and stale-bid handling.

## 30-elevator-settlement-ticket-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `HaulSettleWizard` follows book→haul→settle (`components/game/haul-settle-wizard.tsx`) and BuyerBoard shows the elevator; no Elevator card with bids/settle badge and no inspection panel. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose; the settlement desk shows ticket fields and reconciliation. |
| 4 | Lot quality visible before haul booked | met | Haul wizard rows show grade, moisture, quantity, net/unit (`haul-settle-wizard.tsx:142`); `haulEstimate` uses the moisture dock (`game/haul-plan.ts:35`; `tests/haul-plan.test.ts:55`). |
| 5 | Inspection reveals defects and changes grade | partial | Lot inspection gauges and grade are shown (`market-depth.tsx:201`; `game/lot-quality.ts:228`); the elevator inspection is only a generic tool form (`action-catalog.ts:355`) with no grade-change panel. |
| 6 | Bin-mixing warned with grade consequence | partial | Warning appears in the haul preview (`haul-settle-wizard.tsx:110`; `lot-quality.ts:215`; `tests/lot-quality.test.ts:78`) but states only that combining lowers the grade, not the concrete consequence. |
| 7 | Ticket lines labeled and sum to total | partial | Settlement desk builds labelled rows from ticket fields and notes missing lines (`settlement-desk.tsx:112`, `:400`); gross/shrink/grade/handling lines are not guaranteed. |
| 8 | Ticket total equals posted cash/receivable | met | Engine test `posted cash equals the ticket net` (`contractmarket-fixes-settlement-ticket.test.ts:63`); desk reconciles ticket vs posted side by side (`settlement-desk.tsx:425`; `tests/ticket-reconcile.test.ts:10`). |
| 9 | Drying/cleaning offers cost and improvement | partial | Drying offer shows the engine moisture dock (`haul-settle-wizard.tsx:107`; `haul-plan.ts:66`) but no expected improvement. |
| 10 | Rejected load stays with reason and next step | partial | Severe-moisture refusal keeps cash/inventory (`contractmarket-fixes-settlement-ticket.test.ts:148`) and the lot stays; no next-step card. |
Notes: lot quality, bin mixing, drying cost and ticket reconciliation are real; the ticket is an estimate and there is no Elevator card.

## 31-haul-booking-queue-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `HaulSettleWizard` plus the elevator block; no haul board or delivery calendar. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`); no link to booking or ticket. |
| 4 | Remaining slots, queue, freight before booking | met | `BuyerBoard` shows queue days, booked/capacity, per-slot free units, handling, freight/km and queue cost/h (`market-depth.tsx:321`). |
| 5 | Daily cap enforced on booking and hauling, overbook refused | met | Engine enforces the cap and haul requires a booking (`tests/unit/contractmarket-fixes-elevator-slots.test.ts:88`; `tests/unit/engine/implementation-gaps-closure-phase2.test.ts:180`); the UI surfaces the refusal text. |
| 6 | Ranking used by booking, shows net after freight/wait | unmet | `get_elevator_matrix` ranks destinations but only as a Manual text result (`src/farmbench/tools/registry/logistics.ts:798`); no board and no ranked net in the booking flow. |
| 7 | Queue wait affects settlement, visible while waiting | partial | Queue days are shown (`market-depth.tsx:326`) and bookings carry status/due day/remaining (`settlement-desk.tsx:263`); the settlement-day effect is not shown while waiting. |
| 8 | Missed window changes standing, visible on buyer card | partial | Engine applies delivery-miss standing penalties (`tests/unit/contractmarket-fixes-buyer-standing.test.ts:66`) and the buyer band is shown (`market-depth.tsx:256`); no missed-window notice or standing delta. |
| 9 | Rebook after a miss without losing the load | partial | Engine keeps the load and the wizard can book a new delivery (`haul-settle-wizard.tsx:227`); no guided rebook-after-miss. |
| 10 | Booked destination receives the grain | partial | Destination is prefilled from the form and haul consumes the booking (`implementation-gaps-closure-phase2.test.ts:180`); no explicit destination-match proof in UI or tests. |
Notes: elevator capacity, queue and freight are now rendered; ranking, calendar and missed-window feedback are not.

## 32-delivery-enforcement-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `HaulSettleWizard` chains the delivery steps; no policy chip or delivery checklist card. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`). |
| 4 | Delivery policy visible before a sale | unmet | No delivery policy in `SessionView`/`TurnContext` (`src/_elysia/app/src/protocol.ts:551`) and nothing renders one. |
| 5 | Delivery-required sale cannot post cash until booked+hauled | met | Engine refuses settlement of an unhauled lot with `NOT_AT_ELEVATOR` naming `haul_load` (`contractmarket-fixes-settlement-ticket.test.ts:176`) and haul requires a booking (`implementation-gaps-closure-phase2.test.ts:180`). |
| 6 | Rejection names enabling action and links to it | partial | Engine error names the step (`contractmarket-fixes-settlement-ticket.test.ts:176`) and the haul wizard offers the next chain action (`haul-settle-wizard.tsx:54`); no link from the error. |
| 7 | Instant-settlement run says no delivery required | unmet | No such receipt copy exists. |
| 8 | Receipt shows path taken and links booking/ticket | partial | Settlement desk lists bookings and links ticket records (`settlement-desk.tsx:263`); no `Delivered: booking #12, ticket #34` receipt line. |
| 9 | Delivery checklist reflects real state | partial | `deliveryStage` derives the stage from real booking status (`game/haul-plan.ts:8`; `tests/haul-plan.test.ts:27`) and the wizard shows it; no checklist card. |
| 10 | Compare instant vs delivered outcomes | unmet | Nothing computes or displays both nets. |
Notes: the engine's delivery chain is enforced; the UI lacks the policy statement and the Booked/Hauled/Settled checklist.

## 33-elevator-buyer-ranking-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Matrix read tool is reachable as a specialist form; no board. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose; no board or receipt comparison. |
| 4 | Buyers ranked by net with headline/basis/freight/queue visible | partial | Buyer rows show band/score/multiplier and elevator queue/freight (`market-depth.tsx:256`, `:321`); no rank column, headline or per-buyer basis (basis appears only in the neighbours desk, `neighbours-desk.tsx:279`). |
| 5 | Why-this-rank breakdown adds up to net | partial | `get_elevator_matrix` text walks the components (`logistics.ts:798`); no UI table or drawer. |
| 6 | Cannot enter basis/price, reason explained | partial | Engine ignores caller price/basis (`enh-price-authority.test.ts:82`; `anti-mint.test.ts:61`) but the form still exposes declared price fields (`action-dialog.tsx:279`; fallback keys for `sign_marketing_contract` include `priceCents`). |
| 7 | Competitor activity announced where seen | partial | Alerts surface market notices (`journal-panel.tsx:249`; `components/play/evidence-lists.tsx:143`) and a competitor desk exists (`neighbours-desk.tsx:279`); no queue/price change tied to the board. |
| 8 | Top-ranked buyer chosen receives grain and pays | partial | Destination is carried through booking/haul tools; no ranked-choice UI and no test that the top-ranked buyer settles. |
| 9 | Receipt compares quoted and realized net | unmet | No quoted-vs-realized receipt comparison. |
| 10 | Full/rejecting buyer offers re-rank without losing load | partial | Engine `SLOT_FULL` returns the next available day and keeps the load (`contractmarket-fixes-elevator-slots.test.ts:88`); no re-rank path in the UI. |
Notes: the ranking engine exists only as Manual prose; the desktop shows standing and queue, not a net-ranked board.

## 34-forward-hta-min-price-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Contract tools are specialist forms; RecordsDialog and journal deadlines show contracts; no offer board. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose and deadline rows (`journal-panel.tsx:267`). |
| 4 | All four variants visible with a plain formula | unmet | No offer board or variant chips; only form fields and prose. |
| 5 | Fees disclosed at signing and receipt | partial | Fee bands are shown in the marketing signals (`market-depth.tsx:465`); signing disclosure and receipt lines are generic. |
| 6 | Compare view shows rising and falling outcomes | unmet | No compare drawer or slider. |
| 7 | Moisture-failing delivery repriced/rejected with fix | partial | Engine moisture gate and refusal exist (`contractmarket-fixes-settlement-ticket.test.ts:148`) and lot moisture shows in the haul wizard; no gate dialog with dry/repriced/cancel options. |
| 8 | Shortfall posts buyback payable, visible on contract and receipt | partial | Engine posts a buyback payable (`src/farmbench/engine/marketing-contracts.ts:1323`; `tests/unit/engine/crop-protection-harvest-settlement.test.ts:306`) and it can appear as a `contract_buyback_lien` deadline (`tests/unit/engine/p0-contracts-integrity.test.ts:167`); contract records show shortfall fields (`tests/unit/w4-marketing.test.ts:51`), no receipt line. |
| 9 | Final settled price matches the variant formula | partial | Engine settlement tests cover contract terms (`tests/unit/runner/markets-tools.test.ts`); no UI shows formula vs settled. |
| 10 | Player cannot set a contract price | partial | Caller price/basis fields are ignored and reported (`p0-contracts-integrity.test.ts:88`), but the form still offers price inputs (`price`/`priceCents` in the `sign_marketing_contract` schema). |
Notes: contracts, fees, moisture gates and buybacks are engine-real; there is no variant comparison or delivery-gate surface.

## 35-contract-default-appeal-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Appeal tool is a specialist form; Market records and marketing signals show defaults; no receivables or default detail. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`). |
| 4 | Default shows promised, recovered, haircut, delay | partial | Only default marker strings and a settlement receipts total are shown (`market-depth.tsx:449`); no per-default amounts or delay. |
| 5 | Blacklist marker visible on buyer and explains effect | partial | Blacklist names are listed (`market-depth.tsx:455`; buyer terms blacklist) but there is no buyer card and no effect explanation. |
| 6 | Appeal dialog lists required evidence | partial | `appealEvidenceReady` is shown as ready/missing (`market-depth.tsx:473`) and form fields are visible; no evidence checklist. |
| 7 | Appeal without evidence refused, missing items named | partial | Engine denies an uncorroborated appeal and grants with recorded evidence (`tests/unit/engine/p0-contracts-integrity.test.ts:259`); the UI shows the error text only. |
| 8 | Appeal with evidence changes marker/state, receipt says what | partial | Engine clears the marker, blacklist and restores standing (`p0-contracts-integrity.test.ts:280`); the inbox receipt has no itemized what-changed lines. |
| 9 | Always see blacklist before contracting | partial | Blacklist list is in the market desk, but the sale wizard's counterparty list carries no blacklist status (`grain-sale-wizard.tsx:151`). |
| 10 | Default history inspectable after resolution | unmet | After an appeal the default key and blacklist entry are removed (test); no history view exists. |
Notes: the appeal gate is enforced engine-side; the client has no receivable, default detail or marker history.

## 36-roll-cancel-force-majeure-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Roll/cancel/claim are specialist forms; fee bands and contracts are shown in MarketDesk; no portfolio or options drawer. |
| 2 | Expensive action has preview and confirmation | met | `action-dialog.tsx:102`. |
| 3 | Result visible and inspectable | partial | Inbox prose (`journal-panel.tsx:204`). |
| 4 | Roll, cancel, claim visible with cost or evidence need | partial | Fee bands appear in the marketing signals (`market-depth.tsx:465`) and the tools are in the specialist list; no per-action cost/evidence card. |
| 5 | Each action previews cash and contract state | partial | Review shows the dry-run preview (`action-dialog.tsx:102`); no cash/contract-state preview panel. |
| 6 | Fee charged matches preview and appears on receipt | partial | Engine charges and posts fees/buybacks (`marketing-contracts.ts:630`, `:1323`) and notices record the action (`tests/unit/w4-marketing.test.ts:56`); the receipt is inbox text with no itemized fee line. |
| 7 | Claim without evidence refused, lists what is needed | partial | Engine returns `EVIDENCE_MISSING`/`CLAIM_DENIED` (`p0-contracts-integrity.test.ts:305`); the UI shows text only, not a checklist. |
| 8 | Valid evidence grants relief, contract state reflects it | partial | Engine writes `relieved` with a notice (`w4-marketing.test.ts:57`) and the contract record shows status; no relief receipt. |
| 9 | Cancellation uses engine buyback, not typed price | partial | Buyback is engine-priced (`marketing-contracts.ts:1323`; `crop-protection-harvest-settlement.test.ts:306`) and caller tick args are ignored (`p0-contracts-integrity.test.ts:305`); the UI shows no buyback amount before cancelling. |
| 10 | Compare cost of all three options side by side | unmet | No comparison surface. |
Notes: all three escape hatches exist as engine tools; there is no safe-exit comparison or fee preview UI.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`): market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell.
- **Still open:**
  - all 18 sub-reports remain open (18 in-progress); the walkthrough's own tables count 27 met, 121 partial and 30 unmet criteria.
  - honey grade/buyer bands are engine truth inside `sales.credentials`; no dedicated honey surface renders them.
  - wool/fish lots are real saleable lots (engine `tests/unit/engine/enh-sheep-shear.test.ts:67`), but no animal-products shelf or processor ticket exists.
  - the certification desk is a records browser plus guided application; audit, revocation display and premium-on-sale are missing.
  - IP gates and premium are enforced by the engine; the UI has no gate surface and never shows a premium.
  - standing and default enforcement are engine-real; the UI has a standing list, not a buyer directory or receivable surface.
  - NAV is honest and always on screen, but there is no balance sheet, liquidation view or season results card inside Guided.
  - ...and 12 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
