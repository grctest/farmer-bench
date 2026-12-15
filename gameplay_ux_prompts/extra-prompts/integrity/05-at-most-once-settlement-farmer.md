# At-most-once settlement farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/05-at-most-once-settlement-farmer.md`. Focus: the Guided Farm / evidence-view experience of an ecosystem credit being paid exactly once across the explicit tool and Night auto-settlement.

## Player fantasy

You are the operator who hates paying twice. An ecosystem credit is money for a real verified practice, and it should land exactly once - not because you remembered to avoid the Night path, but because the record itself refuses a second payment. You want one receipt, one ledger line, and a Night summary that says "already settled".

## Goals

- **See eligibility:** which verified records can be paid, what each pays, and why.
- **Settle once:** the explicit settlement tool pays once and writes a completion marker.
- **Skip at Night:** the Night auto-settlement sees the marker and skips the same record with a reason.
- **Follow the money:** one cash credit and one `other_income` posting per record.
- **Separate related payouts:** insurance claims and energy contracts are comparators, not the same control.
- **Prove it:** a seeded year shows each ecosystem credit credited once, or names the double credit.

## Where it appears

- **Guided Farm / evidence view:** the Ecosystem desk's credit card, the settlement receipt, the Night summary, and the Integrity desk's credit ledger.
- **Manual:** the ecosystem settlement tool with a record picker and a read-only receipt column - brief.
- **AI cockpit:** the job view's explicit and Night settlement rows with the record id and result - brief.

## Core loop

1. **Notice** the credit card: record id, verified date, amount, and a status chip "eligible".
2. **Choose** "Settle now", or wait for Night.
3. **Confirm** after the receipt preview: amount, the `other_income` account, and "this record will be marked settled".
4. **See** the receipt and the ledger line; the card becomes "settled - paid once".
5. **Plan** next: advance to Night and confirm the summary lists the record as skipped, not paid.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open ecosystem credits | Ecosystem desk > Credits | - | Eligible, settled and skipped records |
| Settle a credit | Credit card > Settle now | Record | One payment, one receipt, marker written |
| Advance to Night | Day card > Advance | - | Auto-settlement runs and reports skips |
| Inspect completion marker | Receipt > Marker | - | The `credits settled` note and its posting id |
| Run dual-path probe | Integrity desk > Dual-path (labelled test) | Record | Both paths hit; counts of payments and postings |
| Inspect related payouts | Ecosystem desk > Related | - | Insurance and energy one-offs shown separately |
| Export credit evidence | Integrity desk > Credit evidence | Season | Record-by-record payment table |
| Choose a record | Credit card or manual form | Record | Picker of eligible records by practice and verified date, never a raw record id |
| Settle now | Credit card | - | One-click with a receipt preview; stays visible but disabled with "already settled - receipt #..." when done |

## Screens and panels

- **Credit card:** record id, eligibility evidence, amount, status, and a link to the receipt.
- **Receipt:** a "paid once" seal, cash delta, `other_income` delta, posting id, and the marker text.
- **Night summary:** settled rows and skipped rows, each skipped row with "already settled - receipt #...".
- **Dual-path card:** path A, path B, cash credits counted, and ledger postings counted.
- **Related payouts strip:** insurance claim and energy contract, clearly labelled as separate controls.
- **Empty state:** "No verified credits yet. A verified practice will appear here."

## Feedback and consequences

- **Before commitment:** "Settling now pays $X once. Night will skip this record."
- **After commitment:** the journal reads "Ecosystem credit settled: $X to other income (posting #...)."
- **At Night:** "1 record already settled - skipped, no payment."
- **Never hide:** a second posting, a missing marker, or a skipped record with no reason.
- **Deal visible before commitment:** the settle preview shows the amount, the `other_income` account in words and "Night will skip this record" before the player confirms.
- **In-dialog receipt:** the receipt stays with the "paid once" seal, the cash delta, the `other_income` delta, the posting id and the marker text; the Night skip row keeps its own short receipt "already settled - receipt #..., no payment" until dismissed.

## Progression and unlocks

- **New player:** one credit card after the first verified practice.
- **Mid game:** the receipt and the Night summary after the first settlement.
- **Later:** the dual-path probe and the related-payouts strip, once a Night has been inspected.

## Failure and recovery

- "This record is already settled (receipt #...). No second payment was made." -> open the receipt.
- "Night tried to settle a record with no completion marker." -> that is a finding; keep the season.
- "The credit amount is unavailable for this record." -> the card says "unavailable", never a guess.
- A refused second payment stays in the journal and the record keeps its single receipt.

## Workers and automation

Night is the automation. Its summary is the only automated actor, and every row it touched - paid or skipped - can be opened.

## Accessibility and comfort

- Money carries a sign and an account label; the receipt id is copyable.
- Status is icon + word - eligible, settled, skipped - never colour alone.
- The Night summary is a keyboard table; Enter opens a row's receipt or skip reason.
- Reduced motion: the receipt stamp appears without a flourish; sound is opt-in.
- Plain words first - "already paid" before "idempotent".
- Keyboard path: the credit card opens with Enter, the receipt returns to the card, and each Night summary row opens with Enter and closes with Escape back to its row.
- 360 px: the Night summary stacks settled and skipped rows as labelled lines with no horizontal overflow, Settle is a 44 px target, axe reports no serious/critical violations, and the "paid once" seal's name reads "settled once", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a credit is one-time money for a verified practice.
- **Likely misconception:** settling manually and letting Night run will pay twice. The receipt and the skip row show one payment in two places.
- **First success:** settling a credit and seeing Night skip it.
- **Teaching order:** eligible -> settle -> receipt -> Night skip -> dual-path probe.
- **Safe practice:** the dual-path probe runs on a practice snapshot with a test record.

## Usability risks

- **A double payment looks like two incomes** - prevention: one receipt per record and the marker shown; recovery: search the ledger by record id.
- **A Night skip looks like a lost payment** - prevention: "already settled" with a receipt link; recovery: open the receipt.
- **Related payouts are conflated** - prevention: a separate strip with different labels; recovery: open each payout.
- **Trust risk:** a receipt that does not match the ledger - prevention: the receipt shows its posting id and amount; recovery: compare the ledger line.
- **A missing amount read as zero** - prevention: an "unavailable" card, never "$0"; recovery: open the record's eligibility evidence.
- **A disabled Settle with an invisible reason** - prevention: a settled record keeps the control visible with its receipt link; recovery: open the receipt.
- **A second posting hidden as a different line** - prevention: one receipt per record with the marker shown; recovery: search the ledger by record id.

## Emotional experience and pacing

- **Before:** hopeful - a verified practice should pay.
- **During:** cautious, watching the two paths approach the same record.
- **After:** relief when Night skips what was already paid.
- **Peak and ending:** the peak is the Night skip that proves one payment; the ending is a reconciled credit ledger.

## Juice and feedback moments

- **Credit settled** (level 2): the receipt stamps once with the amount; reduced motion: static stamp; sound: a quiet chime, opt-in.
- **Night skips a settled record** (level 1): the row greys with "already settled"; reduced motion: instant; sound: none.
- **Dual-path probe shows one payment** (level 2): both paths in one card with a single count; reduced motion: static card; sound: none.

## Open questions

- Should the explicit settlement tool exist if Night settles anyway?
- How long should a settled credit stay visible on the desk?
- Should related one-off payouts share this ledger view or stay separate?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Settling a record and then advancing to Night produces exactly one cash credit and one `other_income` posting.
- [ ] The Night summary states why a settled record was skipped.
- [ ] The completion marker is visible on the receipt.
- [ ] A record with no amount shows "unavailable", never a guessed value.
- [ ] No raw record id, account code or tool name appears on the credit card; the practice and verified date come first.
- [ ] The settle preview names the amount, the account in words and the Night skip before commitment, and the receipt shows the marker and posting id after.
- [ ] Every skipped Night row states "already settled - receipt #..." and never appears as paid.
- [ ] The Night summary works at 360 px without horizontal overflow.
- [ ] A test names the at-most-once rule: settling then advancing to Night yields exactly one cash credit and one posting.

## Core dependencies (out of scope)

- Ecosystem credit computation, Night auto-settlement and the completion marker are engine authority; the UI displays the receipt and the ledger line.
- The related insurance and energy payouts are engine-owned comparators; the desk shows their results without merging them into this control.
- If the engine does not publish a credit amount, the card keeps an honest unavailable state.
