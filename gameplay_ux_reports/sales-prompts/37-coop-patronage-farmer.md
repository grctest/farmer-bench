# Co-op patronage and member equity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/37-coop-patronage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - co-op capital is real and visible in two places (a Finance desk panel and one market slice), with patronage splits, an equity haircut, capital calls and failure rules in the engine, but there is no co-op card, no distribution card, no equity passbook and no `equity - not cash` labeling.

## What the prompt asks for

- A Co-op card: membership, equity balance, projected patronage and any call due.
- A patronage distribution card that shows the cash half (taxable now) and the equity half (counted at a haircut in net worth) separately.
- An equity passbook: date, event (patronage, capital call, write-down), amount and balance.
- A capital call notice with amount, due date, consequences of missing it and a pay button.
- A co-op health signal so the player can judge staying, delivering more or exiting.
- A failure card: what happened, equity written down, NAV impact and a survivor note.
- Postings visible in cash, equity and net worth, and every posting in the passbook and journal.
- Clear separation of equity from spendable cash everywhere.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op card with membership and equity | partial | partial | no | `Co-op capital` panel in Finance (`finance-desk.tsx:676-724`) from record scraping (`finance-plan.ts:651-678`); the `Co-op patronage` market slice (`market-desk.tsx:732`) carries only `cashPatronageCents`, `taxableIncomeCents`, `lastPatronageYearIndex` (`observe-views.ts:1379-1387`) |
| Patronage cash/equity split | no | no | no | Engine splits 50/50 (`coop.ts:14`, `67-84`) and posts both (`transfers-night.ts:66-140`); the UI shows generic scalars through `EngineSlice` (`market-depth.tsx:594-638`) |
| Equity haircut shown | no | no | no | 15% haircut exists (`coop.ts:17`, `134-144`); `get_coop_status` returns `equityValueCents` and `haircutPct` (`observe.ts:1535-1561`) but is a specialist form only |
| `equity - not cash` labeling | no | no | no | The Finance panel renders retained equity as a plain `MoneyValue` beside cash-like figures (`finance-desk.tsx:694-703`) |
| Equity passbook | no | no | no | No component; journal and inbox carry the postings as text (`transfers-night.ts:110`) |
| Capital call notice with due date | partial | partial | no | Capital call and due day are two rows in the Finance panel (`finance-desk.tsx:704-721`); the call policy is engine-side (`coop-system.ts:78-112`) |
| Consequence of missing a call | no | no | no | Default forfeits equity and standing (`coop-system.ts:195-260`, message at `259`); not shown in the UI |
| Co-op health before failure | no | no | no | Failure writes down equity (`coop-system.ts:469-538`); no health badge is projected |
| Pay/join/deliver actions | partial | partial | no | `deliver_to_coop` has a guided action (`action-catalog.ts:783-788`); `join_coop` (`finance.ts:2007`) and `pay_coop_call` (`finance.ts:2481`) are specialist entries only |
| Failure card and NAV impact | no | partial | no | Failure notice text only; NAV includes `coopEquityValueCents` (`scoring.ts:328`) but the drop is not explained to the player |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- The two co-op readouts disagree in shape and neither is complete: the Finance panel scrapes records for patronage/equity/call/due day, while the market slice reports cash patronage and taxable income. Neither shows the equity haircut value, the membership shares or the health of the co-op.
- Equity is presented as money with no illiquidity label, which is the exact misconception the prompt asks to prevent (`coop.ts:1-6` says equity is illiquid and enters NAV at a haircut).
- The distribution split is not shown even though the engine posts it separately (`transfers-night.ts:75-140`); the player sees one journal sentence.
- There is no passbook; a write-down, a call and a patronage posting cannot be told apart or reconciled.
- A capital call has an amount and a due day but no consequence copy, no preview of after-net-worth and no pay affordance beside it.
- No health badge exists before a failure, so the write-down arrives unannounced.
- The AI cockpit has no co-op summary at all.

## Proposed UX

- **Co-op card (Money group).** Name, `member since day 90`, equity `$8,400 at 85% = $7,140 in net worth`, health badge (`steady`, `stressed`, `failing`), next distribution and call due date. Equity carries the chip `equity - not cash` with a distinct icon from cash.
- **Distribution card.** `Patronage $1,200`: `Cash half $600 - taxable this year` and `Equity half $600 - counts at 85% = $510 in net worth`, then the total and a `See passbook` link.
- **Equity passbook.** A real table: date, event, cash, equity, balance, note. Events are `patronage`, `capital call`, `write-down`, `membership share`. Each row links to its journal entry.
- **Capital call notice.** Amount, due day (`day 44 - in 3 days`), what happens if missed (`5% of equity forfeited, 10 standing points lost`), and `Pay from cash` / `Defer (2 left)` / `Accept forfeiture`. The pay button previews `Cash $18,200 -> $16,000, equity $8,400 -> $10,600`.
- **Failure card.** What happened, `equity written down $8,400`, `net worth -$7,140`, and a survivor note that unpaid grain checks remain exposed.
- **Primary flow:** co-op card -> deliver or pay -> distribution split -> passbook -> call notice -> failure event -> passbook after.

## Data and server needs

- Replace the `coopPatronage` unknown slice with typed fields: equityCents, equityValueCents, haircutPct, membershipShares, cashPatronageCents, taxableIncomeCents, capitalCallCents, callDueDay, health, lastPatronageYearIndex, `enablingTool` (`protocol.ts:816`, `observe-views.ts:1379-1387`).
- Project the patronage split (cash and equity) and the pending distribution from the same source as `patronageSplitCents` (`coop.ts:67-84`).
- Expose passbook entries from the ledger (`coop_equity` account) with event type, day and amount.
- Expose capital-call policy and consequence text from `coop-system.ts:78-112`, `195-260`.
- Expose a health signal before failure and a failure summary with the NAV impact (`coop-system.ts:469-538`, `scoring.ts:328`).
- Redaction: publish the haircut percentage and the health state, not the failure probability internals.

## Accessibility

- Cash and equity use different icons and text labels, never colour alone.
- Amounts are tabular with currency; the passbook is a real table with caption and headers.
- The distribution split is two labelled lines plus a totals row, not a pie.
- Keyboard path: Co-op card > Deliver / Passbook / Call > confirm.
- The failure event is stated in plain sentences and announced politely.
- Reduced motion disables the equity-bar animation; the numbers appear at once.
- Mode labels stay visible: `Guided Farm` on the card, `Manual` + `Human` on the ledger, `AI` on the cockpit co-op trace.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain and can read a cash journal.
- **Likely misconception:** equity is money in the bank. It is not cash: it counts at a haircut in net worth, cannot be spent, and can be written down.
- **First success:** deliver to the co-op, collect patronage, and see half post as cash (taxable now) and half as equity in the passbook.
- **Teaching order:** membership -> delivery and patronage -> the cash/equity split -> the haircut -> capital calls -> failure and write-down.
- **Safe practice:** join after the first harvest with a "deliver and get paid half in cash" lesson; paying a call is previewed with after-net-worth before confirming, and a sandbox co-op can be failed without rank.

## Usability risks

- **Spending equity as if it were cash** - prevention: `equity - not cash` everywhere with a distinct icon; recovery: the passbook shows the haircut value beside the balance.
- **Missing a capital call** - prevention: the call notice shows the due date, the countdown and the consequence; recovery: the failure path offers pay, defer, sell grain or accept forfeiture, each stated.
- **Being surprised by a write-down** - prevention: the health badge warns of stress before failure; recovery: the failure card shows the written-down amount and the NAV impact.
- **Trust risk: reading the cash half as tax-free** - prevention: `taxable now` on the distribution card; recovery: the passbook and journal repeat the split.
- **Treating the Finance panel figure as net-worth value** - prevention: face value and haircut value are shown together, labelled; recovery: the co-op card links to the NAV line that includes it.

## Emotional experience and pacing

- **Before:** belonging and optimism about shared profits.
- **During:** reassurance as patronage accrues; a planning decision at a capital call.
- **After:** satisfaction on a distribution; a sober but fair moment on a write-down.
- **Peak and ending:** the distribution card is the peak; the passbook after a failure is the ending. Remove betrayal: the health badge warned first.

## Juice and feedback moments

- **Patronage distribution** (level 3, a milestone): the cash half drops to cash and the equity half slides into the passbook with the haircut note; reduced motion: two static postings; sound: a coin and a soft clink, opt-in.
- **Equity passbook entry** (level 1): a new row appends with the balance updated; reduced motion: same; sound: none.
- **Capital call notice** (level 2): the notice arrives with its due date and amount and a one-line consequence; reduced motion: static notice; sound: none.
- **Co-op failure** (level 2): the equity bar shrinks in muted tones, not alarm red, with the NAV impact beside it; reduced motion: static numbers; sound: none.

## Open questions

- Do students grasp the haircut before they see it in net worth?
- Is a capital call better as a surprise obligation or a previewed one?
- Does the failure event teach more than a smooth year, and should it be scripted?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The patronage split shows the cash half and equity half separately with their notes.
- [ ] Equity is clearly labeled as not cash and shows its value after the haircut.
- [ ] A capital call has a due date, amount and consequence before it is paid.
- [ ] Paying a call removes cash and updates the equity balance.
- [ ] A co-op failure writes down equity and reduces net worth visibly.
- [ ] The player can see co-op health before delivering or paying.
- [ ] Every posting appears in the passbook and the journal.

## Core dependencies (out of scope)

- Patronage rates, the cash/equity split, the NAV haircut and capital-call policy are engine calibration.
- Co-op failure probability and write-down rules belong to the co-op system.
- Tax treatment of the cash half is a finance-system rule the UI merely labels.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The two co-op readouts disagree in shape and neither is complete: the Finance panel scrapes records for patronage/equity/call/due day, while the market slice reports cash patronage and taxable income. Neither shows the equity haircut value, the membership shares or the health of the co-op.
  - Equity is presented as money with no illiquidity label, which is the exact misconception the prompt asks to prevent (`coop.ts:1-6` says equity is illiquid and enters NAV at a haircut).
  - The distribution split is not shown even though the engine posts it separately (`transfers-night.ts:75-140`); the player sees one journal sentence.
  - There is no passbook; a write-down, a call and a patronage posting cannot be told apart or reconciled.
  - A capital call has an amount and a due day but no consequence copy, no preview of after-net-worth and no pay affordance beside it.
  - No health badge exists before a failure, so the write-down arrives unannounced.
  - The AI cockpit has no co-op summary at all.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
