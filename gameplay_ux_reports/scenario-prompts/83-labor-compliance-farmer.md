# Labour-compliance farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/83-labor-compliance-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the People desk has an Employer obligations card and a payroll board with the deadline, wages due, withholding and overdue days, but there are no per-form filing cards, no PPE store, no sourced penalty ledger and no injury notice; the filing tool itself is not in the dashboard action catalog.

## What the prompt asks for

- See every obligation: filings, due days, filed records, PPE stock, hazard factor, wages payable, the payroll deadline and injury notices before they bite.
- File the minimum-wage report and the guest-worker plan once per year, each with its own due day.
- Handle follow-ups: one bounded charge per late record, tracked by year, never duplicated daily.
- Stock PPE that measurably cuts injury rolls.
- Pay payroll with wages, review withholding, workers' comp premium and penalties before the seven-day deadline.
- Understand scope: what the full-working-age assumption covers and does not, with no invented exemptions.
- Reconcile penalties, injuries and compliance costs against cash and NAV.
- An Employer desk with obligations, payroll, PPE store and penalty ledger; crew hazard and coverage chips; suggestion cards.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Obligations overview | partial | partial | partial | Employer obligations card `people-desk.tsx:898-992`; `LabourDeskView` `protocol.ts:1764-1782` |
| Per-form filing card with year, due day, penalty | no | partial | partial | `file_labour_compliance` tool `compliance.ts:924-957`; no catalog entry in `action-catalog.ts` |
| Filed records visible | no | partial | partial | status tool returns filings and previews `compliance.ts:1012-1050`; not projected into the desk |
| Bounded follow-up charge, once per year | partial | partial | partial | requirements `labour-compliance.ts:51-75`; follow-up `:38-48`; UI shows unfiled markers only `people-desk.tsx:951-961` |
| PPE store with stock and exposure | no | partial | partial | `buy_ppe` action `action-catalog.ts:1523-1527`; no store panel and no hazard coverage |
| Hazard factor on crew chips | no | no | no | `ppeHazardFactor` `labour-compliance.ts:184-211`; not in `LabourDeskView` |
| Payroll deadline and wages due | yes | yes | partial | due badge and wages `people-desk.tsx:1026-1040`; `payrollDeadline` `crew-plan.ts:752-776` |
| Withholding and comp premium before payment | partial | partial | partial | withheld shown `people-desk.tsx:1041-1045`; premium computed at settlement `labor-payroll.ts:98-102, 212-217` |
| Pay a partial amount with the remainder visible | partial | yes | partial | `amountCents` input `action-fields.ts:1006-1008`; generic form `action-dialog.tsx:623-692` |
| Set workers' comp coverage | no | yes | partial | `set_workers_comp` tool `labor-payroll.ts:229-265`; no catalog entry |
| Penalty ledger with sources | partial | partial | partial | one aggregate `people-desk.tsx:920-938`; last penalty night only |
| Injury notice with cause and cost | no | partial | partial | injured/ill count `people-desk.tsx:1519`; no cause, cost or missing protection |
| Season reconciliation to NAV | partial | n/a | n/a | labour rows `season-recap.ts:188-196`; no NAV tie-out |
| Empty state that teaches the payroll deadline | no | n/a | n/a | roster sentence `people-desk.tsx:1598-1601` has no payroll lesson |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- There is no Employer desk or tab and no per-form obligations list. The filings exist only as a specialist tool (`compliance.ts:924-957`) and an aggregate "unfiled markers" line (`people-desk.tsx:951-961`).
- Filed records, due days and annual liability previews are returned by `get_labour_compliance_status` (`compliance.ts:1012-1050`) but nothing projects them into the People desk.
- The penalty ledger is one number, a count and the last night (`people-desk.tsx:920-938`); there are no per-line source, date and amount rows, so a double charge cannot be seen as two linked lines.
- There is no PPE store: no stock, unit cost, covered hazard or exposed crew. The only PPE surface is the generic `buy_ppe` form (`action-catalog.ts:1523-1527`), and the hazard factor never reaches the crew chips.
- The payroll card shows withheld pay but not the workers' comp premium, even though `pay_payroll` computes and returns it (`labor-payroll.ts:98-102, 212-217`).
- `set_workers_comp` has no Guided entry (`labor-payroll.ts:229-265`).
- Injury notices are a count (`people-desk.tsx:1519`); cause, cost and the missing protective action are not shown.
- No suggestion card names a filing deadline; the generic deadline card only says "Review a deadline" (`suggestions.ts:428-441`).
- The full-working-age assumption is only in the tool description (`compliance.ts:930-933`), not in player-facing copy.
- The annual reset is implied by the filing ids but never stated on a card, so "I filed it once" has no visible counter-evidence.
- The empty state is a plain sentence (`people-desk.tsx:1598-1601`) with no "first payroll is due seven days after wages accrue" lesson.

## Proposed UX

- **Employer desk (or an Employer tab on People):** four compact cards in one column - Obligations, Payroll, PPE store, Penalty ledger - with a single "needs you" strip at the top.
- **Obligations list:** one card per form with name, year, due day, countdown chip, status (Unfiled / Filed / Late), the capped penalty and a File button. The annual reset is written on the card, not in a tooltip.
- **Payroll card:** accrued wages, withholding, comp premium, penalties, due date, and one Pay action opening a receipt preview with wages / premium / cash after. A partial payment keeps the remainder visible with the same deadline.
- **PPE store:** four rows with stock, unit cost, the hazard each covers and the crew exposed without it; a coverage line shows stocked versus assigned. Buying updates the hazard chip on the roster.
- **Penalty ledger:** a table with source (compliance pass or payroll pass), date, amount and a link between duplicates; a dispute note says what evidence to keep.
- **Injury notice:** worker, cause, cost and the missing protective action, with a link to the PPE row.
- **Primary flow:** People -> Employer -> due strip -> file or pay -> receipt -> row clears -> journal entry.
- **Progressive disclosure:** the four cards stay collapsed to a header with one count each; only the due card opens.

## Data and server needs

- Extend `LabourDeskView` (`protocol.ts:1764-1782`) with per-filing rows (id, year, due day, filed day, status, penalty preview), PPE stock and hazard factor, and penalty lines with sources; the engine already holds them (`labour-compliance.ts:51-75`; `compliance.ts:1012-1050`).
- Expose `file_labour_compliance` and `set_workers_comp` in the dashboard action catalog with bounded defaults (current year, full amount).
- Surface the `pay_payroll` payload - `paidCents`, `premiumCents`, `remainingPayableCents`, `coveredHands`, `payBasisCents`, `reviewWithheldCents` (`labor-payroll.ts:212-221`) - in the dry-run preview and the receipt.
- Filing deadlines already enter the deadline projection (`observe-alerts.ts:880-896`; payroll at `:899-906`), so obligation countdowns can reuse those rows.
- Injury cause and cost need a labour-incident projection; if the engine does not publish it, the desk must show an honest unavailable state.

## Accessibility

- Dates are spelled out and countdowns are text ("due in 3 days"), never colour alone (`people-desk.tsx:1026-1035` is already worded).
- Money is tabular with units; withholding, premium and penalties stay separate labelled lines.
- Forms are keyboard-complete with inline validation; the penalty ledger is a table with a source column and a caption for screen readers.
- Reduced motion removes the receipt count-up while final values remain.
- 360 px: the obligations list, payroll card and penalty ledger stack to one column with no horizontal overflow; 44 px targets on File, Buy and Pay.
- The due chips' accessible names include the day count they visibly show ("Minimum-wage report, due in 3 days").

## Player mental model and learnability

- **Prerequisites:** an employer has recurring paperwork and a payday.
- **Likely misconception:** filing once covers forever, or payroll is just wages. The annual reset and the withholding/comp lines must be visible on the card.
- **First success:** paying the first payroll on time and watching the due date clear.
- **Teaching order:** read status -> pay payroll -> file a report -> buy PPE -> handle a late follow-up.
- **Safe practice:** practice mode; filings are previewed and no penalty is charged without a confirmation.

## Usability risks

- **A deadline is missed silently** - prevention: a countdown on each form card and on the payroll board; recovery: file late and see the capped penalty.
- **A penalty is charged twice** - prevention: the ledger shows each source and links duplicates; recovery: a dispute card with the evidence.
- **PPE is bought but not used** - prevention: coverage shows stocked versus assigned; recovery: assign it.
- **One filing is assumed to cover another** - prevention: each form gets its own card and year.
- **An estimate is read as a posted penalty** - prevention: "estimated" versus "posted" labels; recovery: the ledger receipt.
- **The Pay button is disabled with no visible reason** (insufficient cash, nothing owed) - prevention: the reason is written under the button; recovery: the line links to the fix.
- **A partial payment disappears from view** - prevention: the remainder stays on the card with its own countdown; recovery: pay the rest from the same card.

## Emotional experience and pacing

- **Before:** mild anxiety about the mailbox.
- **During:** the order of a checklist cleared one line at a time.
- **After:** relief when payroll clears; a sting when a penalty lands.
- **Peak and ending:** the peak is a full annual cycle with no penalties; the ending is the season summary. Remove arbitrary punishment: every charge names its cause.

## Juice and feedback moments

- **Payroll clears** (level 2): the due chip turns to Paid and the cash and liability rows settle together; reduced motion: final rows; sound: a soft ledger click, opt-in.
- **Filing accepted** (level 2): the form card stamps Filed and the countdown disappears; reduced motion: static stamp; sound: none.
- **Penalty-free year** (level 3): the season summary shows a zero-penalty line and the compliance badge fills; reduced motion: static badge; sound: one warm tone, opt-in.

## Open questions

- How much payroll math should the player see versus a plain total?
- Should penalties be punitive or primarily teachable?
- How do we make compliance satisfying without making it the whole game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each annual filing is unique per year and shows its due date and penalty.
- [ ] A late filing posts a capped penalty immediately, and the follow-up is charged once.
- [ ] PPE stock is visible and changes the crew's hazard factor.
- [ ] Payroll shows the seven-day deadline, withholding and comp premium before payment.
- [ ] If a penalty is charged by two passes, both lines are visible with their sources.
- [ ] The season summary reconciles penalties, injuries and compliance costs to cash and NAV.
- [ ] No raw tool name, JSON or worker id appears on the Employer desk; forms read by name and year and workers by name.
- [ ] Filing year, payroll amount and PPE quantity are bounded, unit-labelled and defaulted (full balance, current year, one item).
- [ ] The payroll preview shows owed, cash on hand, deadline countdown and the late penalty beside the amount field, with wages, withholding and premium as separate lines.
- [ ] Every filing, purchase and payment ends in a receipt with `Do another`, and the penalty ledger gains the row on the same screen.
- [ ] A partial payment leaves a visible remainder with its due date; nothing is charged twice without both lines shown.
- [ ] The desk and payroll dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a late filing posts one capped penalty, and a payroll paid in two parts posts two receipts summing to the balance.

## Core dependencies (out of scope)

- Filing requirements, due days, penalty caps and follow-up charges are engine rules (`labour-compliance.ts`).
- Payroll settlement, workers' comp premiums and claims are engine/Night truth (`labor-payroll.ts`).
- PPE hazard factors and injury rolls are engine models; the UI shows their inputs and results.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
