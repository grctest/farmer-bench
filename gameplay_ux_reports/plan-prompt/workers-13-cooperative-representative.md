# Cooperative representative (Prairie Growers Co-op) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-13-cooperative-representative.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the co-op is still a set of scattered facts rather than a place: standing and the counterparty shell live in the Counterparty panel, patronage, retained equity, capital call and due day are four cells in the Money desk's Co-op capital panel, patronage also appears as a Market slice, and join/deliver/pay-call/leave are reachable as generic tool forms or quick actions. What moved since the previous report is small: capital-call refusals now have plain sentences (`CALL_ALREADY_SCHEDULED`, `NO_OUTSTANDING_CALL`), `coop_capital_call` has a player-facing label, and co-op haul distance now reads the seeded neighbour's catalog distance instead of a flat 28 km. No old gap is fully fixed: there is still no co-op card, membership panel, capital-call banner with days left and a funding-source picker, delivery tracker, premium-over-spot preview, patronage statement or separately labelled competing farm, and leaving the co-op still hides its forfeiture schedule behind a generic irreversible form.

## What the prompt asks for

- Membership as a living relationship: equity, calls, patronage, deliveries and standing.
- The commitment taught: a capital call has a due date and a consequence.
- The premium real and conditional: contracted delivery of conforming grain earns more than spot.
- The co-op kept distinct from the competing NPC farm at every touchpoint.
- Default and recovery understandable: missing a call or delivery is costly but not the end.
- A Co-op card, a Membership panel, a Delivery contract tracker, a Capital call banner and a Patronage statement.
- Manual join, deliver and answer-call forms, and an AI-cockpit co-op job view over equity, calls, deliveries, premium and standing.
- Before commitment: the exact premium over spot, the standing effect, the equity change and the cash movement.
- Warnings before a call, a shortfall and a costly exit; after commitment, journal lines, updated equity and cash, a standing delta with a reason and a statement entry.
- A missed call shows a penalty and an equity write-down, never a silent reset.
- Delivery quantity bounded by the bushels left on contract, with premium versus spot and grade eligibility previewed.
- A two-step leave confirmation that discloses the standing penalty and rejoin cooldown.
- Accessibility: call amounts and due dates as text plus countdown, equity and patronage as labelled rows, word-plus-colour bands, a progress bar plus "1,200 of 2,000 bu", reduced motion, keyboard reachability, 360 px stacking, 44 px targets, axe-clean, and a banner name that states amount and due date.
- The same standing vocabulary as crew and neighbours, no automatic call payment, a pre-fundable reserve, and AI rationale with results.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op card: name, kind, distance, standing, member status, equity, next obligation | partial | partial | partial | Counterparty row shows only kind/id/role/standing `counterparty-panel.tsx:108-131`; standing card and gauge `counterparty-panel.tsx:184-216`; capital cells `finance-desk.tsx:1335-1383`; no combined card |
| Membership panel: equity, haircut, calls, patronage, cash | partial | partial | no | Co-op capital panel `finance-desk.tsx:1335-1383`; `coopCapital` `finance-plan.ts:634-680`; haircut only in tool copy `finance.ts:2133` and `observe.ts:1544` |
| Capital call banner with amount, due date, days left, consequence | partial | partial | no | Amount and due day `finance-desk.tsx:1364-1379`; Money calendar marker `finance-plan.ts:781-785`; no banner, no days-left count, no consequence |
| Funding source and deferral | partial | partial | no | `coop_capital_call` with `defer` `finance.ts:2220-2232`; generic form; no cash-versus-reserve picker |
| Delivery contract tracker: committed, delivered, remaining, premium | partial | partial | no | Contract delivered/remaining `contract-book.tsx:173-174`; delivery form `action-fields.ts:906-909`; no co-op tracker |
| Premium over spot preview | no | no | no | Premium described `community.ts:515-516`; computed at delivery and returned only in the result `community.ts:841-869` |
| Patronage statement: volume, rate, cash, retained | partial | partial | no | Market slice `market-desk.tsx:1364-1368`; Money figure `finance-desk.tsx:1344-1351`; no statement |
| Co-op distinct from the competing farm | partial | partial | partial | "Co-op records" chip `neighbours-desk.tsx:272`; competitor table mixes kinds `competitor-plan.ts:7,55-75`; no role labels |
| Standing in one band vocabulary | yes | yes | partial | `bandFor` `counterparty-plan.ts:463-469`; gauge `counterparty-panel.tsx:194-207` |
| Default penalty and repair path | partial | partial | no | Capital-call refusal copy `language.ts:476-477,811-812`; no penalty preview or repair card |
| Pre-commit deal summary | partial | partial | no | No co-op case in `action-summary.ts:466-483` |
| In-dialog receipt with "Do another" | yes | partial | partial | `action-dialog.tsx:1043-1133` |
| Missing values read "not published yet" | partial | partial | partial | `NOT_REPORTED` `finance-desk.tsx:1346-1377`; "not reported" `neighbours-desk.tsx:457-461`; "not published" `:464` |
| Empty state | partial | n/a | n/a | "No co-op capital reported." `finance-desk.tsx:1340` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard; n/a = the mode has no surface for it.

## Gaps

Prior gaps were re-checked one by one against the current code; all remain open unless marked otherwise, and new findings are marked (new).

- No co-op card: the membership facts are split between the Money desk (`finance-desk.tsx:1335-1383`), the Counterparty panel (`counterparty-panel.tsx:108-216`) and the Market patronage slice (`market-desk.tsx:1364-1368`), and no surface names the co-op as a place.
- No membership panel: equity, haircut, calls outstanding, patronage earned and cash received are never assembled; the haircut is still only described in tool copy (`finance.ts:2133`, `observe.ts:1544`).
- The capital call is four cells in a Finance panel; there is no banner with days left, consequence, Pay/Plan, a cash-versus-reserve source picker or the defer option the tool supports (`finance.ts:2220-2232`).
- No delivery tracker and no premium preview: `deliver_to_coop` names the trusted-member premium and the gates in its description (`community.ts:515-516`), but the form shows only lot and quantity (`action-fields.ts:906-909`) and the premium appears only in the result (`community.ts:841-869`).
- No patronage statement: the Market slice is an opaque `EngineSlice` (`market-desk.tsx:1364-1368`) and the Money panel has one figure (`finance-desk.tsx:1344-1351`).
- The co-op and the competing farm share the same tables: `competitorRows` matches `neighbour|competitor` (`competitor-plan.ts:7,55-75`), and the only separation is a chip count (`neighbours-desk.tsx:268-273`) and a "Kind" column (`neighbours-desk.tsx:445-478`).
- `leave_coop` is irreversible with a forfeiture schedule (`action-catalog.ts:2498-2512`; `finance.ts:2531-2536`) but the form does not spell out the standing penalty or rejoin cooldown.
- No default penalty or repair path is rendered; there is no card showing what a missed call costs and how to recover. The refusal sentences (`language.ts:476-477,811-812`) explain an error, not the consequence of a miss.
- No co-op-specific preview: `action-summary.ts:466-483` has no co-op case, so the deal is only visible in the engine's raw field list.
- A `coop_contract` delivery booking is a real destination (`logistics.ts:195-215,247`) but the co-op queue and slot are not shown anywhere.
- (new) Co-op capital is still read by regex across records (`finance-plan.ts:634-643`) rather than from a typed co-op view, so a record that happens to carry a `capitalCall`-ish field can surface in the panel with no membership context beside it.
- (new) The leave action has no confirmation copy naming forfeiture: `coopDeparture` is applied inside `leave_coop` (`finance.ts:2531-2549`) and the only client signal is the generic irreversible acknowledgement (`action-catalog.ts:2507`; `action-dialog.tsx:787-797`), which says the action cannot be undone but names no forfeiture, standing penalty or rejoin cooldown.

## Proposed UX

- **Co-op card** in the Neighbours directory: Prairie Growers Co-op, a member badge, standing band, equity value with a "not spendable" note, the next obligation and a primary `Open membership`.
- **Membership panel:** a ledger of Equity (with the haircut beside it), Calls outstanding, Patronage earned and Cash received, plus Join or Leave in the footer. Leave is a two-step confirmation that spells out the penalty and cooldown.
- **Capital call banner**, pinned on the farm HUD and repeated in the card: amount, due date, days left, what happens if missed, and `Pay` / `Plan`. Pay opens a source picker (cash or reserve) with balances and the cash-after line; defer is offered with its seven-day bound.
- **Delivery tracker:** committed, delivered and remaining bushels, a bar plus "1,200 of 2,000 bu", each delivery's premium above spot, grade eligibility and a `Deliver` action bounded by the remaining contract.
- **Delivery preview:** lot, bushels, grade, moisture/shrink, premium above spot, standing effect and the cash/equity split, all before confirm.
- **Patronage statement:** per year, volume delivered, rate, cash share and retained share, with "not published yet" rather than zero when the engine has not posted it.
- **Competitor card:** a separate "Competing farm" card for the Prairie competitor, never inside the co-op card.
- **Repair path:** after a miss, a card with the penalty, the equity write-down and `Pay late` / `Rebuild standing`.
- **Receipt:** each delivery, call payment or statement read ends in the panel with its settled lines and "Do another".
- **AI cockpit:** a co-op job strip with equity, call, delivery, premium and standing changes, quiet and labelled.

## Data and server needs

- Project membership state: member status, shares, equity, haircut, calls outstanding, patronage cash and retained, and cash received; `coopCapital` (`finance-plan.ts:634-680`) already reads part of this.
- Project the capital call as an obligation with due day, days left, consequence, funding sources (cash, reserve) and the deferral cap.
- Project delivery contract rows with committed, delivered, remaining, premium per delivery and grade eligibility; contract rows already carry delivered and remaining (`contract-book.tsx:173-174`).
- Project the premium quote over spot per lot before delivery; the engine computes it at delivery (`community.ts:841-869`).
- Project a patronage statement per year; if the engine does not retain the rows, label them "not published yet".
- Keep the co-op and the competing farm as distinct kinds or roles in the community and competitor projections rather than one regex (`competitor-plan.ts:7`).
- Project the replay guard or transfer id into the receipt details, and expose the departure forfeiture before the leave action (`finance.ts:2531-2549`).

## Accessibility

- Call amounts and due dates are text plus a countdown, never a bare bar.
- Equity and patronage are labelled rows with one currency format.
- Standing bands pair colour with a word.
- Delivery progress is a bar plus "1,200 of 2,000 bu".
- Reduced motion disables bar animation; the value stays.
- Leaving is a two-step confirmation with the penalties spelled out.
- Join, Deliver, Pay and the statement are keyboard reachable, the panel and tracker stack at 360 px with no horizontal overflow, and Deliver/Pay/Join keep 44 px targets.
- Axe is clean on the membership panel, and the call banner's accessible name states the amount and due date rather than "Call #3".

## Player mental model and learnability

- **Prerequisites:** the student knows grain can be sold and that a co-op is owned by its members.
- **Likely misconception:** a co-op is just another buyer. Membership brings equity, capital calls with due dates, patronage and a delivery premium that is conditional on grade.
- **First success:** join, deliver one conforming lot, and see the premium settle above spot on the statement.
- **Teaching order:** joining and equity, delivery and premium, the capital call, then the patronage statement and the repair path.
- **Safe practice:** the first capital call is small and the banner shows the penalty before it can be missed.

## Usability risks

- **Missing a capital call** - prevention: the banner shows amount, due date and consequence; recovery: `Pay late if allowed` or `Rebuild standing`.
- **Delivering non-conforming grain for the premium** - prevention: the contract grade is on the tracker; recovery: `Regrade` or `Deliver elsewhere`.
- **Confusing the co-op with the competing farm** - prevention: separate cards with their own labels; recovery: each delivery names its counterparty.
- **Reading patronage as cash** - prevention: the statement splits cash share from retained equity; recovery: the membership panel shows both.
- **Treating equity as spendable money** - prevention: the equity row carries a "not spendable" note beside the haircut; recovery: the panel shows what a call would draw from cash instead.
- **A capital call payment defaulting to a funding source the player did not choose** - prevention: the source picker shows cash and reserve with balances and defaults only when one is sufficient; recovery: the banner keeps the call unpaid and says why.

## Emotional experience and pacing

- **Before:** belonging, read at the membership panel.
- **During:** the commitment of deliveries and calls.
- **After:** pride at a patronage statement; accountability after a default.
- **Peak and ending:** the patronage statement is the ending. Remove the feeling that equity is abstract money.

## Juice and feedback moments

- **Delivery settled** (level 2 Guided Farm / 1 Manual / 0 AI cockpit): the tracker advances and the premium line posts above spot; reduced motion: instant numbers; sound: none.
- **Capital call paid** (level 2 Guided Farm / 1 Manual / 0 AI cockpit): the banner clears and equity stays whole; reduced motion: same; sound: none.
- **Patronage statement** (level 1): the statement rows fill with cash and retained shares; reduced motion: same; sound: none.

## Open questions

- Do students value equity when it is not spendable today?
- Is the premium over spot enough to make the co-op feel worth the commitment?
- Should leaving the co-op be available at all, or does it invite a trap?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can join the co-op, deliver grain and see a premium without reading JSON.
- [ ] A capital call shows amount, due date and consequence before the player acts.
- [ ] The co-op and the competing NPC farm are never conflated in any screen.
- [ ] Missing a call or a delivery has a visible penalty and a recovery path.
- [ ] Equity is visible in the membership panel and reflected in the farm's value.
- [ ] A non-conforming lot cannot collect the premium.
- [ ] No raw tool name, JSON or co-op id appears on the membership panel; equity rows say what they are and whether they are spendable.
- [ ] Capital call amount, due date, funding source and consequence are visible before Pay, and cash after paying is previewed.
- [ ] Every delivery, call payment or statement read ends in an in-dialog receipt with settled lines and a "Do another" action.
- [ ] Missing values (unposted patronage, pending equity) read "not published yet", never zero.
- [ ] At 360 px the panel and tracker do not overflow horizontally, axe is clean of serious/critical violations, and a test names the premium-only-on-conforming-grade behaviour.

## Core dependencies (out of scope)

- Equity valuation, call sizing and timing, patronage rate, penalties, haircut and settlement are engine rules; the UX displays them.
- The co-op catalog entity and the NPC farm are catalog data; the UX reads them.
- No home-life or social relationship with the co-op is simulated.
