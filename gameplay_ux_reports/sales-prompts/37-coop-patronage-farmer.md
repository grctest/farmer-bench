# Co-op patronage and member equity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/37-coop-patronage-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a player flow; partially supported at the data layer. The server publishes co-op capital facts, but it types the headline field as `coopPatronage?: unknown` (`src/_elysia/app/src/protocol.ts:1528`), and the client reduces them to a single "Co-op patronage" statistic (`market-desk.tsx:1365-1366`) plus a small capital row in Finance (`finance-desk.tsx:1336-1380`). There is no distribution card, no equity passbook, no capital-call notice with a Pay flow, and no failure card. Most critically, the client's `coopCapital` reads only amounts (`finance-plan.ts:654-675`); it never labels equity as "not cash" or applies the haircut in net worth, which is the prompt's central teaching point.

## What the prompt asks for

- Make patronage understandable: half cash (taxable now), half member equity with a haircut in net worth.
- Make the equity half tangible: a balance that grows with patronage and shrinks with a capital call or failure.
- Make capital calls a real obligation with a due date and consequences.
- Show co-op health so the player can judge whether to stay, deliver more or exit.
- Keep every posting visible in cash, equity and net worth.
- Provide a Co-op card, distribution card, equity passbook, capital-call notice and failure card.
- Preview delivery value, projected patronage share, call amount and after-net-worth; end in an in-dialog receipt.
- Never show equity as spendable cash; label it "equity - not cash" everywhere.
- Give AI mode deliveries, patronage postings, capital-call payments and the write-down in the trace.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op recognised as a counterparty | partial | partial | no | `counterparty-plan.ts:12`, `:16`; `neighbours-desk.tsx:34`, `:272` |
| Patronage amount surfaced anywhere | partial | partial | no | Single stat `market-desk.tsx:1365-1366`; typed as unknown `protocol.ts:1528` |
| Retained equity, capital call and due day shown | partial | partial | no | `finance-desk.tsx:1336-1380`; `finance-plan.ts:654-675` |
| Cash/equity split with taxable and haircut notes | no | no | no | No split label in `finance-desk.tsx`; glossary only `glossary.ts:463-467` |
| Equity passbook with balance and history | no | no | no | No passbook component; amounts are a definition list `finance-desk.tsx:1346-1380` |
| Equity labelled "not cash" | no | no | no | Never in the client; `finance-plan.ts:638` matches the word only to parse records |
| Capital-call notice with Pay and consequence | no | no | no | Due day shown `finance-desk.tsx:1376-1378`; no pay flow or consequence text |
| Co-op health badge and failure event | no | no | no | No health or failure view; `language.ts:510` mentions failure only as a message |
| Distribution receipt and double-claim guard | no | no | no | Generic receipt `action-dialog.tsx:969-1129`; no distribution action |
| Deliver-to-coop action available | partial | partial | no | `action-catalog.ts:1185-1189`; `action-fields.ts:421`, `:906` |
| Co-op deadlines in the calendar | partial | partial | no | Capital calls typed as calendar markers `finance-plan.ts:715`, `:784` |
| AI co-op equity trace | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332`; no equity payload |

## Gaps

- The headline field is untyped. `coopPatronage?: unknown` (`protocol.ts:1528`) means no client can reliably render cash half, equity half, haircut or balance; the market desk shows one number (`market-desk.tsx:1365-1366`).
- `coopCapital` reads amounts only (`finance-plan.ts:654-675`); it carries `patronageCents`, `retainedEquityCents`, `capitalCallCents` and `dueDay` but no split, no net-worth value and no "not cash" label.
- There is no passbook. The Finance row is a static definition list (`finance-desk.tsx:1346-1380`), not an event/balance ledger.
- No distribution flow exists, so there is no preview (gross, cash half, equity half at haircut, net worth before -> after) and no receipt.
- A capital call has a due day but no amount preview, consequence text or Pay action; the empty state is `No co-op capital reported` (`finance-desk.tsx:1340`).
- Co-op health, suspension and failure are only engine messages (`language.ts:510-512`) with no card or warning badge, so a write-down arrives without a prior signal.
- The AI trace shows tool names (`decision-trace-panel.tsx:326-335`) but no patronage posting or equity write-down payload.

## Proposed UX

- **Co-op card** in Neighbours or Finance: `Valley Co-op · member since day 96`, equity balance, health badge (`healthy / under stress`), next distribution day and any call due, with buttons `Deliver`, `Passbook`, `Call`, `Standing`.
- **Distribution card**: gross patronage, `Cash half - taxable now`, `Equity half - counts at 70% in net worth`, total, and `Net worth $X -> $Y`; `Collect` opens the shared preview + receipt.
- **Equity passbook**: a real table of date, event (`patronage / capital call / write-down`), amount and running balance, with the haircut value beside each equity row; at 360 px the table scrolls in its own region.
- **Capital-call notice**: amount, due day, consequence of missing it and `Pay`; the amount field is bounded by the unpaid balance, defaults to the full call, and shows `Balance remaining after payment` live.
- **Failure card**: what happened, equity written down, NAV impact, remaining position and a survivor note; the health badge warned earlier, so remove the sense of betrayal.
- **In-dialog receipt**: collecting or paying ends inside the dialog with the cash posting, equity posting after haircut and passbook before -> after, with `Do another delivery` / `Done`.
- **Labels everywhere**: `equity - not cash` with a distinct icon, tabular currency, and the split announced in words. Empty state: `You are not a member of a co-op. Visit the Co-op office to join.`
- **Manual**: keep membership, delivery and equity-ledger tool forms; render the same passbook and split table from published data.
- **AI cockpit**: a co-op strip per turn — deliveries, patronage postings, call payments, write-down — with cash and equity effects separated.

## Data and server needs

- Replace `coopPatronage?: unknown` (`protocol.ts:1528`) with a typed view: co-op id/name, membership day, health band, equity balance, haircut percentage, projected patronage, next distribution day and open calls with due days.
- Publish a bounded passbook event list (date, event type, amount, balance, haircut value) and a once-only distribution posting with a claim id for the double-claim guard.
- Publish the after-net-worth projection for a distribution and a call, plus a failure event with write-down and remaining position.
- Publish the cash half's taxable-now flag as a label the UI can render; do not compute tax.
- Redaction: co-op equity is farm-private; keep it out of shared leaderboards and compare views, and show it only in the co-op card, passbook and trace.

## Accessibility

- Keyboard path: Co-op card -> Deliver / Passbook / Call -> confirm; dialogs trap focus and Escape returns to the card.
- Cash and equity use distinct icons and labels, not just colour.
- Amounts are tabular with currency; the passbook is a real table with headers.
- The failure event is stated in plain sentences.
- Reduced motion disables the equity bar animation.
- At 360 px the distribution card and passbook stack with no page-level horizontal overflow (the passbook scrolls its own table region); Pay and Collect keep 44 px targets.
- Axe reports no serious/critical violations with the call dialog open; names match visible content ("Cash half - taxable now", "Equity half - counts at 70% in net worth"), and the split is announced in words.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain and can read a cash journal.
- **Likely misconception:** equity is money in the bank. It counts at a haircut in net worth and can be written down.
- **First success:** deliver to the co-op, collect patronage, and see half post as cash (taxable now) and half as equity in the passbook.
- **Teaching order:** membership, delivery and patronage, the cash/equity split, the haircut, capital calls, failure and write-down.
- **Safe practice:** join after the first harvest with a simple lesson; paying a call is previewed with after-net-worth before confirming.

## Usability risks

- **Spending equity as if it were cash** - prevention: `equity - not cash` is labelled everywhere with a distinct icon; recovery: the passbook shows haircut value beside balance.
- **Missing a capital call** - prevention: notice shows due day and consequence; recovery: failure path offers sell grain, take a loan or accept forfeiture with the consequence stated.
- **Surprised by a write-down** - prevention: health badge shows financial stress before failure; recovery: failure card shows written-down amount and NAV impact.
- **Reading the cash half as tax-free** - prevention: `taxable now` note on the distribution card; recovery: passbook and journal repeat the split.
- **A Collect button disabled with no reason** - prevention: card says `No distribution yet - next one day 240` instead of a greyed button; recovery: the button appears when a distribution posts.
- **Equity read at full balance in net worth** - prevention: passbook shows balance and haircut value side by side; recovery: receipt repeats `counts at X% in net worth`.

## Emotional experience and pacing

- **Before:** belonging and optimism about shared profits.
- **During:** reassurance as patronage accrues; a planning decision at a capital call.
- **After:** satisfaction on a distribution; a sober but fair moment on a write-down.
- **Peak and ending:** the distribution card is the peak; the passbook after a failure is the ending. Remove betrayal - the health badge warned.

## Juice and feedback moments

- **Patronage distribution** (level 3): cash half drops to cash and equity half slides into the passbook; reduced motion: two static postings; sound: coin and soft clink, opt-in.
- **Equity passbook entry** (level 1): a row appends with balance updated; reduced motion: same; sound: none.
- **Capital call notice** (level 2): notice arrives with due day and amount; reduced motion: static; sound: none.
- **Co-op failure** (level 2): equity bar shrinks in muted tones, not alarm red, with NAV impact; reduced motion: static numbers; sound: none.

## Open questions

- Do students grasp the haircut before they see it in net worth?
- Is a capital call better as a surprise obligation or a previewed one?
- Does the failure event teach more than a smooth year, and should it be scripted?

## Acceptance criteria

- [ ] The patronage split shows cash half and equity half separately with their notes.
- [ ] Equity is labelled as not cash and shows its value after the haircut.
- [ ] A capital call has a due date, amount and consequence before it is paid.
- [ ] Paying a call removes cash and updates the equity balance.
- [ ] A co-op failure writes down equity and reduces net worth visibly.
- [ ] The player can see co-op health before delivering or paying.
- [ ] Every posting appears in the passbook and the journal.
- [ ] No raw tool name, JSON or co-op id appears; the co-op is named.
- [ ] The call amount is bounded by the unpaid balance, defaults to full, and shows the remaining balance before Pay is enabled.
- [ ] The distribution review shows both halves and net worth before -> after before Collect.
- [ ] Collecting or paying ends on a receipt that reconciles to the preview and cannot be collected twice.
- [ ] A test names the haircut: net-worth contribution equals balance x published haircut, never the full balance.
- [ ] At 360 px the card and passbook stack with no horizontal overflow and axe is clean.

## Core dependencies (out of scope)

- Patronage rates, the cash/equity split, the NAV haircut and capital-call policy are engine calibration.
- Co-op failure probability and write-down rules belong to the co-op system; tax treatment of the cash half is a finance-system rule the UI merely labels.
- A typed co-op read model must exist before the passbook and split can be shown; until then the UI says "not published" rather than guessing.
