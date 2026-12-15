# Co-op patronage and member equity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/37-coop-patronage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the co-op seam is real end to end (patronage split, 15% NAV haircut, annual capital call, deferral cap, default and failure write-down) and some of its numbers reach the dashboard, but there is no co-op card, no distribution split, no equity passbook, no health signal, and equity is rendered exactly like cash.

## What the prompt asks for

- A Co-op card showing membership, equity balance, projected patronage and any capital call due.
- A patronage distribution card that separates the cash half (`taxable now`) from the equity half (`counts at X% in net worth`).
- An equity passbook: date, event (patronage, capital call, write-down), amount and running balance.
- A capital call notice with amount, due date, the consequence of missing it and a pay button.
- A co-op health signal before failure so the player can stay, deliver more or exit.
- A failure card: what happened, equity written down, NAV impact and a survivor note.
- Every posting visible in cash, equity and net worth, and every posting in the passbook and journal.
- Equity labelled as not spendable cash everywhere it appears.
- Join, deliver, pay and view-equity as first-class actions, not specialist forms.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op membership, shares and equity | partial | partial | no | `Co-op capital` panel scrapes records (`finance-desk.tsx:1200`, `finance-plan.ts:652-676`); no membership, shares or standing row |
| Patronage cash/equity split | no | no | no | Split exists in `coop.ts:73-89`; the Market card shows only `Co-op patronage` cash (`market-desk.tsx:1075`, `observe-views.ts:1812`) |
| Equity at its haircut value, labelled | no | partial | no | 15% haircut enters NAV (`scoring.ts:328`, `coop.ts:134-145`); `get_coop_status` returns `equityValueCents` and `haircutPct` but only as a Manual tool (`observe.ts:1538`) |
| `equity - not cash` labelling | no | no | no | Retained equity is a plain `MoneyValue` beside cash-like rows (`finance-desk.tsx:1219-1226`); the glossary only says patronage is taxable (`glossary.ts:462-467`) |
| Equity passbook / history | no | no | no | No component reads the `coop_equity` ledger account; the journal gets one notice line (`transfers-night.ts:61-170`) |
| Capital call amount and due day | partial | partial | no | Two rows in the Finance panel (`finance-desk.tsx:1229-1244`) plus the scheduled deadline in Obligations; terms in `coop-system.ts:95-112` |
| Consequence of missing a call | no | no | no | Deferral cap 3, default forfeits 5% equity and 10 standing (`coop.ts:41-50`, `coop-system.ts:199-283`); no copy states it |
| Co-op health before failure | no | no | no | Failure is scheduled only after a real default (`coop-system.ts:152-175`) and writes equity to zero (`coop-system.ts:473-560`); nothing is projected |
| Join / deliver / pay / leave | partial | partial | no | `deliver_to_coop` is a guided action (`action-catalog.ts:1181-1186`); `join_coop`, `coop_capital_call`, `pay_coop_call`, `leave_coop` are Manual-only (`finance.ts:2120`, `2212`, `2594`, `2523`) |
| Failure card and NAV impact | no | partial | no | Failure notice text (`coop-system.ts:473-560`) and a `record_coop_failure` tool (`finance.ts:2486`); the NAV drop is never explained |
| AI cockpit co-op summary | no | no | no | `coopPatronage` is typed `unknown` (`protocol.ts:1452`) and `desks.community.coop` is `unknown` too (`protocol.ts:2396`) |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- Two readouts disagree in shape: the Finance panel scrapes arbitrary records for patronage/equity/call/due day (`finance-plan.ts:632-676`) while the Market slice publishes only `cashPatronageCents`, `taxableIncomeCents` and `lastPatronageYearIndex` (`observe-views.ts:1810-1816`). Neither shows shares, haircut value or standing.
- Equity is rendered exactly like cash even though the engine's own doc comment says it is illiquid and enters NAV at a haircut (`coop.ts:1-6`).
- The distribution split is invisible although the Night posts cash and equity as two ledger legs with distinct accounts (`transfers-night.ts:61-170`).
- No passbook exists, so a capital call, a patronage allocation and a write-down cannot be told apart or reconciled against the balance.
- The capital call has an amount and a due day but no countdown, no consequence copy and no pay affordance beside it; `coop_capital_call` is buried in the tool list.
- Join is not in the Guided Farm action catalog at all: a student cannot become a member from the guided surface, only deliver.
- No health badge is projected before failure, so the write-down arrives unannounced even though it is triggered by the member's own prior default (`coop-system.ts:152-166`).
- The co-op standing, band and terms multiplier are published by the engine (`observe.ts:4581-4599`) but the Neighbours desk only counts co-op records (`neighbours-desk.tsx:271`) and never shows them.
- The glossary entry teaches taxability but not the haircut or the call obligation (`glossary.ts:462-467`).

## Proposed UX

- **Co-op card (Finance desk, Money group).** Header `Prairie Co-op · member since day 90`, a health badge (`steady`, `stressed`, `failing`), `Equity $8,400 face · $7,140 in net worth (85%)` with the chip `equity - not cash` and a passbook icon distinct from the cash icon, next distribution `day 365`, call `$840 due day 44 (in 3 days)`.
- **Distribution card.** `Patronage $1,200`: `Cash half $600 - taxable this year` and `Equity half $600 - counts at 85% = $510 in net worth`, a totals row, and `See passbook`.
- **Equity passbook dialog.** A real table: date, event, cash leg, equity leg, balance and note. Event chips: `membership share`, `patronage`, `capital call`, `call default`, `write-down`. Each row links to its journal entry and to the `coop_equity` ledger line.
- **Capital call notice.** Amount, due day with countdown, `Missing it forfeits 5% of your equity and 10 standing points`, and three verbs: `Pay from cash` (preview `Cash $18,200 -> $16,000 · equity $8,400 -> $10,600`), `Defer (2 of 3 left)` and `Accept forfeiture`.
- **Failure card.** Plain sentences: what happened, `equity written down $8,400`, `net worth -$7,140`, `unpaid grain checks stay exposed`, and `Talk to the co-op` / `Find another buyer`.
- **Delivery flow.** Lot picker of saleable bushel lots, quantity bounded by the lot, a preview of `graded quote + trusted-member premium`, then the patronage split that delivery itself allocates (`community.ts:625-860`).
- **Primary flow:** Co-op card -> Deliver or Pay call -> preview -> confirm -> distribution/split card -> passbook row -> journal entry.
- **Empty state:** `You are not a member of a co-op. Join from the Co-op office - the share is $1,000 and enters net worth at 85%.`

## Data and server needs

- Replace the `unknown` payloads with a typed `CoopView`: `equityCents`, `equityValueCents`, `haircutPct`, `membershipShares`, `cashPatronageCents`, `taxableIncomeCents`, `capitalCallCents`, `callDueDay`, `callDeferralsLeft`, `standing`, `band`, `health`, `enablingTool`, `prerequisite` (`protocol.ts:1452`, `protocol.ts:2396`; source `observe.ts:4549-4600`).
- Project the pending distribution split from the helper the Night uses (`patronageSplitCents`, `coop.ts:73-89`; `transfers-night.ts:61-170`).
- Expose passbook rows from the `coop_equity` and `coop_patronage` ledger accounts with event type, day and amount.
- Expose call terms and consequence copy from `coopCapitalCallTerms` (`coop-system.ts:95-112`) and the default path (`coop-system.ts:199-283`).
- Expose a health signal derived from standing, defaults and due calls before `writeDownCoopFailure` runs (`coop-system.ts:473-560`).
- Publish failure exposure (`coopFailureExposure`, `coop.ts:228-243`) with the NAV delta it caused.
- Add `join_coop` and `coop_capital_call` to the guided action catalog with bounded fields and previews.
- Redaction: publish the haircut percentage and health band, not failure-probability internals.

## Accessibility

- Cash and equity use different icons and text labels, never colour alone; `equity - not cash` is a text chip.
- Amounts are tabular with a currency unit; face value and haircut value are two labelled cells, not a tooltip.
- The passbook is a semantic table with caption and column headers, navigable row by row.
- The distribution split is two labelled lines plus a totals row, not a pie chart.
- Keyboard path: Co-op card -> Deliver / Passbook / Call -> preview -> confirm; dialogs trap focus and return it to the card.
- The call countdown is text (`in 3 days`), not a shrinking bar alone; the failure event is announced politely.
- Reduced motion disables any equity-bar shrink and the coin/slide split; both postings appear as static rows.
- Mode labels stay visible: `Guided Farm` on the card, `Manual` + `Human` on the ledger, `AI` on the cockpit summary.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain and can read a cash journal line.
- **Likely misconception:** equity is money in the bank. It cannot be spent, counts in net worth at a haircut and can be written down by a default or a failure.
- **First success:** deliver a load to the co-op, collect the year's patronage, and see half post as taxable cash and half as an equity passbook row with the haircut note.
- **Teaching order:** membership share -> delivery and patronage -> cash/equity split -> haircut -> capital call -> default consequences -> failure and write-down.
- **Safe practice:** join after the first harvest with a `deliver and get paid half in cash` lesson; a call is previewed with after-net-worth before paying; a sandbox co-op can fail without rank.

## Usability risks

- **Spending equity as if it were cash** - prevention: `equity - not cash` everywhere with a distinct icon; recovery: the passbook shows face value and haircut value side by side.
- **Missing a capital call** - prevention: the notice shows amount, due day, countdown and consequence; recovery: pay, defer, sell grain or accept forfeiture, each stated with its result.
- **Being surprised by a write-down** - prevention: the health badge warns `stressed` before `failing`; recovery: the failure card itemises the written-down equity and the NAV impact.
- **Trust risk: reading the cash half as tax-free** - prevention: `taxable this year` on the distribution card; recovery: the passbook and journal repeat the split.
- **Trust risk: taking the Finance panel figure as net-worth value** - prevention: face and haircut value always appear together and labelled; recovery: the card links to the NAV line that includes the equity.
- **A call notice with no pay button** - prevention: the notice carries its three verbs inline; recovery: `coop_capital_call` stays reachable from the notice after a refusal.

## Emotional experience and pacing

- **Before:** belonging and optimism about shared profits.
- **During:** reassurance as patronage accrues; a deliberate planning beat when a call arrives.
- **After:** satisfaction on a distribution; a sober, fair moment on a write-down.
- **Peak and ending:** the distribution card is the peak; the passbook after a failure is the ending. Remove betrayal by making the health badge the earlier warning.

## Juice and feedback moments

- **Patronage distribution** (level 3, milestone): the cash half drops into the cash meter and the equity half slides into the passbook row with the haircut note; reduced motion: two static postings with the same labels; sound: a coin and a soft clink, opt-in.
- **Equity passbook entry** (level 1): a new row appends and the balance settles, no count-up; reduced motion: same; sound: none.
- **Capital call notice** (level 2): the notice arrives with its due date and amount and a single firm scale; reduced motion: static notice; sound: none.
- **Co-op failure** (level 2): the equity bar shrinks in muted tones with the NAV impact beside it, never alarm red; reduced motion: static numbers; sound: none.

## Open questions

- Do students grasp the haircut before they see it in net worth, or must the passbook show both values first?
- Is a capital call better as a surprise obligation or one previewed at membership?
- Does a scripted failure teach more than a smooth year, or does it feel punitive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The patronage split shows the cash half and the equity half separately with their notes.
- [ ] Equity is labelled not cash and shows its value after the haircut.
- [ ] A capital call shows amount, due date and consequence before it is paid.
- [ ] Paying a call removes cash and updates the equity balance in the passbook.
- [ ] A co-op failure writes down equity and reduces net worth visibly.
- [ ] The player can see co-op health before delivering or paying.
- [ ] Every posting appears in the passbook and the journal.
- [ ] A test names the haircut behaviour: the net-worth contribution of equity equals balance x published haircut, never the full balance.

## Core dependencies (out of scope)

- Patronage rates, the cash/equity split, the NAV haircut and capital-call policy are engine calibration (`coop.ts:14-50`).
- Co-op failure probability and write-down rules belong to the co-op system (`coop-system.ts:152-175`, `coop-system.ts:473-560`).
- Tax treatment of the cash half is a finance-system rule the UI merely labels (`transfers-night.ts:39-60`).
- The co-op buyer's standing record and band come from the buyer-standing system (`buyer-standing.ts:104-149`).
