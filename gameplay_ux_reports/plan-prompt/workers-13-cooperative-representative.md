# Cooperative representative (Prairie Growers Co-op) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-13-cooperative-representative.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - co-op equity, capital call and patronage are readable in the Finance desk's Co-op capital panel and the co-op is a counterparty row with a delivery action, but there is no Co-op card, membership panel, capital-call banner, delivery tracker or patronage statement, and join, pay, leave and default repair are specialist forms only.

## What the prompt asks for

- Make membership a living relationship: equity, calls, patronage, deliveries and standing.
- Teach the commitment: a capital call has a due date and a consequence.
- Make the premium real and conditional: contracted delivery of conforming grain earns more than spot.
- Keep the co-op distinct from the competing NPC farm at every touchpoint.
- Make default and recovery understandable: missing a call or delivery is costly but not the end.
- Provide the Co-op card in Neighbours, the Membership panel, the Delivery contract tracker, the Capital call banner and the Patronage statement.
- Support joining, delivering, paying a call, reading a statement, leaving (with disclosed penalty and cooldown), checking standing and recovering a default.
- Preview the equity change, cash movement, premium versus spot and standing effect before commitment.
- Warn about an upcoming call, a delivery shortfall and leaving penalties.
- After commitment: journal lines, updated equity and cash, a standing delta with a reason, and a statement entry.
- A missed call shows a penalty and an equity write-down, never a silent reset.
- Keep no automatic capital-call payment; a pre-funded reserve is allowed and the banner says whether funds are available.
- In AI mode, show call and delivery decisions with their economic rationale and results.
- Keep calls as text plus countdown, equity rows labelled, delivery progress as bar plus bushels, and leaving as a two-step confirmation.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op card with standing, equity and next obligation | partial | no | no | A co-op row can appear in `counterparty-panel.tsx:124-297`; the Finance desk shows equity figures (`finance-desk.tsx:676-729`) but no card or next obligation |
| Membership panel with equity and patronage | partial | no | no | Four labelled figures only (`finance-desk.tsx:676-729`); no haircut note, calls outstanding, deliveries or statement |
| Capital call banner with due date and consequence | partial | no | no | `finance-plan.ts:782` adds a capital-call marker to the finance calendar strip (`finance-desk.tsx:1076-1082`); no amount consequence or Pay |
| Delivery contract tracker | no | no | no | No tracker; contract state is not projected |
| Patronage statement | partial | no | no | A patronage figure in the Finance panel and a raw `coopPatronage` EngineSlice (`market-desk.tsx:732`) |
| Join the co-op | partial | partial | no | `join_coop` is a tool (`finance.ts:2007`); not a curated action |
| Deliver grain with premium preview | partial | partial | no | Curated `coop-deliver` (`action-catalog.ts:783-789`) opens the generic form; `deliver_to_coop` prices it (`community.ts:505-860`) |
| Pay a capital call | partial | partial | no | `pay_coop_call`, `schedule_coop_capital_call` and `coop_capital_call` are tools (`finance.ts:2099-2481`); no UI |
| Leave the co-op with penalty disclosure | no | partial | no | `leave_coop` exists (`finance.ts:2410`); no two-step confirmation or cooldown copy |
| Standing band and history | partial | partial | no | Generic counterparty band (`counterparty-plan.ts:337-350`); no co-op history |
| Recover a default | no | partial | no | `record_coop_failure` exists (`finance.ts:2373`); no repair path is shown |
| Co-op versus competing NPC farm | partial | no | no | Competitors are a separate record kind, but no screen labels the co-op against them |
| AI co-op decision view | no | no | partial | `AIScreen.tsx:343-353` and `:806-899` are a raw log stream and timeline |

## Gaps

- `src/_astro/src/components/game/finance-desk.tsx:676-729` shows patronage, retained equity, capital call and due day as four numbers with no action, no delivery or standing context, and no statement.
- `src/_astro/src/components/game/market-desk.tsx:732` dumps co-op patronage through the generic `EngineSlice`, which flattens it to labelled facts with no meaning.
- `src/_astro/src/game/action-catalog.ts` has only `coop-deliver` (`:783-789`); join, pay, schedule, leave, statement and default repair are specialist forms from the tool list.
- `src/farmbench/engine/observe.ts:2404-2423` publishes a rich co-op view - standing, band, enabling tool, prerequisite, community terms multiplier and label, retained margin, cooldown - but `protocol.ts:931-947` types `community.coop` only as bounded `unknown`, and `observation.ts:640-646` passes it through.
- `src/_astro/src/game/counterparty-plan.ts` treats the co-op as one more row, so membership status, equity and penalties have no home.
- No delivery tracker carries the contract grade, bushels committed, delivered or remaining, or the premium per delivery; `deliver_to_coop` computes these server-side.
- A capital call is a calendar tone only (`finance-plan.ts:782`), with no "if missed" sentence and no Pay or Plan.
- No leave confirmation spells out the standing penalty and rejoin cooldown, and no default repair card explains the write-down.
- Nothing distinguishes the co-op from the competing NPC farm in a player-facing label; both are ids in a list.

## Proposed UX

- **Co-op card (Guided, Neighbours):** name, kind badge, distance and bearing, standing "71 - Good", member status, equity value with the haircut note, and the next obligation ("Capital call $2,400 due in 14 days"). A distinct icon from the competing farm.
- **Membership panel:** ledger rows for equity, retention haircut, calls outstanding, patronage earned, cash received and deliveries, with year tabs and a Statement link.
- **Capital call banner:** amount, due date, days left, "If missed: 5% equity write-down and standing loss", a reserve line ("Reserve covers this call" or "Cash short by $400"), and Pay or Plan.
- **Delivery contract tracker:** bushels committed, delivered and remaining as a bar plus "1,200 of 2,000 bu", the contract grade beside the lot grade, and the premium earned per delivery versus spot.
- **Patronage statement:** volume delivered, rate, cash share and retained share per year, with a note that retained equity is not spendable cash.
- **Deliver dialog:** lot picker, quantity, window, the premium preview versus spot, standing effect, equity change and cash movement; Confirm is the player's.
- **Leave flow:** two-step confirmation spelling out the standing penalty and the rejoin cooldown before the final button.
- **Default repair card:** "The call was missed. Standing fell and 5% of equity was written down." with Pay late if allowed and Rebuild standing.
- **Primary flow:** the banner shows a call -> open membership -> read equity and consequence -> Pay or Plan -> preview -> confirm -> the banner clears, equity and cash update, and the journal records it.

## Data and server needs

- Add a typed `coop` projection to `TurnContext`: membership, equity cents, retained equity, haircut, shares, calls outstanding, next call (amount, due day, consequence), cash patronage, standing, band, terms multiplier label, cooldown, deliveries (committed, delivered, grade, premium) and default exposure.
- Give counterparties an explicit kind (`coop`, `neighbour`, `competitor`, `landlord`, `buyer`, `foodBank`) so no screen can conflate them.
- Extend `PreviewResult` for co-op tools with premium versus spot, equity delta, cash delta and standing delta.
- Emit calls and delivery shortfalls as actionable alerts with amount, due day and enabling tool.
- Keep statements and delivery receipts durable in `SessionDetail` (inbox or records), not only the last tool result.
- Reuse `/preview`; a read-only `GET /api/sessions/:sessionId/coop` would let the panel refresh without a tool round.

## Accessibility

- Capital call amounts and due dates are text plus a countdown.
- Equity and patronage are formatted consistently and broken into labelled rows that say cash versus retained.
- Standing bands pair colour with a word.
- Delivery progress is a bar plus "1,200 of 2,000 bu".
- Reduced motion disables bar animation; the value stays.
- Leaving the co-op is a two-step confirmation with the penalties spelled out.

## Player mental model and learnability

- **Prerequisites:** the student knows grain can be sold and that a co-op is owned by its members. The call banner assumes they can read a due date and a cash balance.
- **Likely misconception:** a co-op is just another buyer, or equity is spendable money. Membership brings equity, calls with dates, patronage and a grade-conditional delivery premium - the statement must split cash share from retained equity.
- **First success:** join, deliver one conforming lot, and see the premium settle above spot on the statement.
- **Teaching order:** joining and equity -> delivery and premium -> the capital call -> the patronage statement and repair path. Each arrives with its first obligation, not as a feature tour.
- **Safe practice:** the first call is small, the banner shows the penalty before it can be missed, and no call is paid automatically - the student always confirms.

## Usability risks

- **Missing a capital call** - prevention: the banner shows amount, due date, days left and the consequence; recovery: `Pay late if allowed` or `Rebuild standing`.
- **Delivering non-conforming grain for the premium** - prevention: the contract grade sits on the tracker beside the lot grade; recovery: `Regrade` or `Deliver elsewhere` without losing the grain.
- **Confusing the co-op with the competing farm** - prevention: separate cards with their own labels and icons; recovery: every delivery receipt names its counterparty.
- **Trust risk: reading patronage as cash** - prevention: the statement splits cash share and retained equity in labelled rows; recovery: the membership panel shows both with the haircut note.
- **Assuming a capital call was paid automatically** - prevention: no call is auto-paid, any AI-proposed plan is labelled, and Pay is the player's; recovery: the ledger shows the payment and its source.

## Emotional experience and pacing

- **Before:** belonging - the student is a member-owner, not a customer.
- **During:** the commitment of deliveries and calls; each obligation should feel like a real promise with a date.
- **After:** pride at a patronage statement; accountability, not shame, after a default.
- **Peak and ending:** the patronage statement is the ending. Remove the feeling that equity is abstract money with no meaning.

## Juice and feedback moments

- **Delivery settled** (level 2): the tracker advances and the premium line posts above spot; reduced motion: instant numbers; sound: none.
- **Capital call paid** (level 2): the banner clears and equity stays whole; reduced motion: same; sound: none.
- **Patronage statement** (level 1): the rows fill with cash and retained shares; reduced motion: same; sound: none.
- **Shortfall warning** (level 1): the tracker marks the gap ("60% delivered, 2 weeks left") with the penalty at risk; reduced motion: same; sound: none.

## Open questions

- Do students value equity when it is not spendable today?
- Is the premium over spot enough to make the co-op feel worth the commitment?
- Should leaving the co-op be available at all, or does it invite a trap?
- Does the membership panel make capital calls feel like a duty rather than a surprise bill?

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

## Core dependencies (out of scope)

- Equity valuation, call sizing and timing, patronage rate, penalties, haircut and settlement are engine rules. The UX displays them.
- The co-op catalog entity and the NPC farm are catalog data; the UX reads them.
- No home-life or social relationship with the co-op is simulated.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/finance-desk.tsx:676-729` shows patronage, retained equity, capital call and due day as four numbers with no action, no delivery or standing context, and no statement. - still open
  - `src/_astro/src/components/game/market-desk.tsx:732` dumps co-op patronage through the generic `EngineSlice`, which flattens it to labelled facts with no meaning. - still open
  - `src/_astro/src/game/action-catalog.ts` has only `coop-deliver` (`:783-789`); join, pay, schedule, leave, statement and default repair are specialist forms from the tool list. - still open
  - `src/farmbench/engine/observe.ts:2404-2423` publishes a rich co-op view - standing, band, enabling tool, prerequisite, community terms multiplier and label, retained margin, cooldown - but `protocol.ts:931-947` types `community.coop` only as bounded `unknown`, and `observation.ts:640-646` passes it through. - still open
  - `src/_astro/src/game/counterparty-plan.ts` treats the co-op as one more row, so membership status, equity and penalties have no home. - still open
  - No delivery tracker carries the contract grade, bushels committed, delivered or remaining, or the premium per delivery; `deliver_to_coop` computes these server-side. - still open
  - A capital call is a calendar tone only (`finance-plan.ts:782`), with no "if missed" sentence and no Pay or Plan. - still open
  - No leave confirmation spells out the standing penalty and rejoin cooldown, and no default repair card explains the write-down. - still open
  - Nothing distinguishes the co-op from the competing NPC farm in a player-facing label; both are ids in a list. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
