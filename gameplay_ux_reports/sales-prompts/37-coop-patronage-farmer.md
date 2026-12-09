# Co-op patronage and member equity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/37-coop-patronage-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The co-op observation already publishes equity, value, capital call, patronage, standing and the enabling tool, and all membership tools exist, but there is no co-op card, distribution split or passbook.

## What the prompt asks for

- A Co-op card: name, membership since, equity balance, health badge, next distribution and call due date.
- A distribution card showing gross patronage, the cash half (taxable now), the equity half (counts at X% in net worth) and the total.
- An equity passbook table: date, event (patronage, capital call, write-down), amount and balance.
- A capital call notice: amount, due date, consequences of missing it and a pay button.
- A failure card: what happened, equity written down, NAV impact and a survivor note.
- Warnings for a call due soon, forfeiture, co-op financial stress and the taxable cash half.
- Equity always labelled `equity - not cash`, never shown as spendable.
- Actions to join, deliver, collect patronage, pay a call and view equity.
- An empty state.
- An AI cockpit view of deliveries, patronage postings, call payments and the write-down.
- A hauling chore in the crew panel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op card with equity, health, next call | no | no | no | `observation.coop` (`equityCents`, `valueCents`, `capitalCallCents`, `standing`, `band`, `enablingTool`, `prerequisite`) exists in `src/farmbench/engine/observe.ts:2074` but is unrendered |
| Distribution split card | no | no | no | `sales.coopPatronage` (`cashPatronageCents`, `taxableIncomeCents`, `lastPatronageYearIndex`) is unrendered |
| Equity passbook table | no | partial | no | `get_coop_equity` is a specialist tool; its text result is the only ledger |
| Capital call notice | partial | partial | no | Journal deadlines tab shows `coop_capital_call` kind, days and amount (`journal-panel.tsx`); no consequences or pay button |
| Failure card and write-down | no | partial | no | `record_coop_failure` is a generic tool; no event card |
| Equity labelled not-cash | no | no | no | Equity is not displayed at all |
| Join/deliver/collect/pay actions | no | partial | no | `join_coop`, `deliver_to_coop`, `pay_coop_call` are generic `SchemaForm` tools |
| AI deliveries and equity | no | no | partial | `AIScreen.tsx` logs and `/runs` transcript tool names only |

## Gaps

- `TurnContext` does not project the `coop` or `coopPatronage` observation slices.
- No Co-op card, distribution split or passbook component exists in `src/_astro/src`.
- The capital call is only a deadline amount; the consequence of missing it and a pay action are missing.
- Equity and cash are not visually distinguished anywhere because equity is not shown.
- Co-op failure and write-down have no event surface.

## Proposed UX

- **Co-op card** (Guided Farm, right column): name, `Member since Y1 D40`, `Equity $4,200` with a `not cash` label, health badge, `Next distribution day 320` and `Call due day 180`.
- **Distribution card** (when patronage posts): `Patronage $2,000 - Cash $1,000 (taxable now) - Equity $1,000 (counts at 70% = $700) - Total $2,000`.
- **Equity passbook** (drawer): a real table with Date, Event, Amount and Balance, plus `Haircut value $2,940` at the top.
- **Capital call notice**: `$600 due day 180`, `If unpaid: equity may be forfeited`, `Pay call`.
- **Failure card**: `Co-op failed - equity written down $4,200 -> $0; NAV -$2,940`, with a plain-language explanation.
- **Empty state**: `You are not a member of a co-op. Visit the Co-op office to join.`
- **Primary flow**: card -> deliver/pay -> confirm with cash and equity preview -> passbook entry -> NAV update.

## Data and server needs

- Add a `coop` projection to `TurnContext` from the existing `coop` observation: equityCents, valueCents (after haircut), membershipShares, capitalCallCents, cashPatronageCents, standing, band, next distribution day, call due day, health label, `enablingTool`, `prerequisite`.
- Include the cash/equity split and the haircut percentage in the distribution payload.
- Provide the passbook history from the ledger or co-op equity events.
- Include capital-call consequences and the failure write-down in structured inbox `details`.
- Redaction: keep co-op failure probability and write-down rules hidden; show the applied haircut.

## Accessibility

- Cash and equity use distinct icons and labels, not just colour.
- Amounts are tabular with currency; the passbook is a real table.
- The failure event is stated in plain sentences.
- Keyboard path: Co-op card -> Deliver/Passbook/Call -> confirm.
- Reduced motion disables the equity bar animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The patronage split shows the cash half and equity half separately with their notes.
- [ ] Equity is clearly labelled as not cash and shows its value after the haircut.
- [ ] A capital call has a due date, amount and consequence before it is paid.
- [ ] A co-op failure writes down equity and reduces net worth visibly.

## Core dependencies (out of scope)

- Patronage rates, the cash/equity split, the NAV haircut and capital-call policy are engine calibration.
- Co-op failure probability and write-down rules belong to the co-op system.
- Tax treatment of the cash half is a finance-system rule the UI merely labels.
