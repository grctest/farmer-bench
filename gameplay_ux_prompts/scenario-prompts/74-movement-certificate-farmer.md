# Movement-certificate farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/74-movement-certificate-farmer.md`. Focus: the Guided Farm experience of keeping every animal movement legal and documented.

## Player fantasy

You are the recordkeeper who keeps the farm legal. Every animal that arrives, leaves or walks to pasture has a line, a certificate and a premises ID behind it - and you always know a standstill before it bites. The fantasy is a paper trail so clean that no sale is ever blocked by surprise.

## Goals

- **See before moving**: premises IDs, movement history, certificates, paging cursors and active standstill clocks, for a herd or an animal, before any move or sale.
- **Log movements and issue certificates**: one action records the movement and issues the permit, with head counts, destination premises and counterparty in plain fields.
- **Handle arrivals properly**: purchase records, the arrival standstill, certificate timing and the release path - identical at every outlet.
- **Survive standstills and quarantine**: a disease report or order blocks movement and sales, the rejection is non-destructive, and recovery is visible.
- **Know what verification means**: whether a public action actually samples movement records or only trusts a stored flag.
- **Keep sales legal**: certificate, standstill, quarantine, withdrawal and deadstock gates with parity across live sale, auction, processor and product outlets.
- **Repeat within the year**: multiple documented moves and legal sales, with bounded history that never erases a certificate a later sale still needs.

## Where it appears

- **Guided Farm:** the Programs desk with a Movement log; the Certificate card; the Arrival checklist; the Standstill banner; the Chain-audit panel; the sale ticket; the season summary.
- **Manual:** livestock and foundation tool groups - brief here: `manage_livestock action=movement`, `get_livestock_movements`, `manage_livestock action=standstill_status`, `get_chain_audit` with herd and premises pickers.
- **AI cockpit:** movement calls, certificate records, standstill state and rejected-call codes - brief here.

## Core loop

1. **Notice** the movement log and the standstill banner: what moved, what is pending, what is blocked.
2. **Choose** a move (arrival, departure, pasture) or a certificate, or read the chain audit.
3. **Confirm** after a preview of the movement record, the certificate, the destination premises and the standstill it may trigger.
4. **See** the record in the log, the herd history and the audit.
5. **Plan** the next move or sale around the standstill clock.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read movements | Movement log | Herd, date range | Paged movement history with certificates |
| Log a movement | Movement card | Herd, head, destination, counterparty | Appends the movement and issues the permit |
| Check standstill | Banner | Herd | Days left, reason, release day |
| Report a disease | Standstill banner | Herd, disease | Starts a standstill and blocks sales |
| Read chain audit | Audit panel | Herd | Audit evidence recorded for movements |
| Preview a sale | Sale ticket | Herd, outlet | Gates shown before cash posts |
| Set the movement head | Movement card | Herd, head | A bounded whole-number stepper (1 to the herd head, default all) with the unit "head" and the herd's remaining head shown |
| Pick the destination | Movement card | Premises | A premises picker by name and ID, filtered to valid destinations, with a warning when the move starts a standstill |

## Screens and panels

- **Movement log:** rows of date, herd, head, from and to premises, certificate ID, and counterparty; paged with an explicit cursor and a count.
- **Movement card:** herd picker, integer head, destination premises, counterparty, optional certificate ID, a note, and a checkbox for "unreported" that is worded as a violation, not an option.
- **Certificate card:** certificate ID, issued day, expires, the herd it covers, and a link to the movement it belongs to.
- **Arrival checklist:** purchase record, standstill days, quarantine, withdrawal, certificate - each with status and release.
- **Standstill banner:** a persistent strip while active: reason, days left, blocked actions, and the release day.
- **Chain-audit panel:** what evidence exists and an explicit line saying whether any movement was actually sampled.
- **Empty state:** "No movements logged. When you buy, sell or move animals to pasture, they appear here with their certificate."

## Feedback and consequences

- **Before commitment:** the movement record, the certificate, destination, standstill consequence and any sale block - all stated plainly.
- **After commitment:** the log row, the certificate, the herd history line and the audit note.
- **Warnings:** standstill active, certificate expiring, arrival not yet recorded, disease order in force.
- **Never hide:** a standstill, the certificate a sale depends on, or the fact that an audit did not sample records (MV-02). A retention cap that could drop an old certificate must be stated where it applies.
- **In-dialog receipt:** a movement keeps its receipt in the dialog - seal, herd, head, from and to premises, the certificate reference and the standstill it starts - until the player dismisses it.
- **Deal before commitment:** the review repeats the movement record, destination, certificate and the standstill consequence on one screen with any sale block it creates, and Back keeps the herd and destination.

## Progression and unlocks

- **New player:** one herd, one movement, one certificate.
- **Mid game:** arrival discipline and standstills after the first purchase.
- **Later:** chain audit, multi-premises moves, and a full-year compliance review.

## Failure and recovery

- "This herd is under a 14-day standstill. Sales resume on day 208." -> the banner stays until release.
- "The certificate for this movement has expired." -> issue a new certificate from the card.
- "A disease order blocks movement but not pasture access within the same premises." -> the banner states exactly what is blocked.
- "You cannot sell this animal yet: the arrival record is missing." -> the checklist links to the missing record.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Paperwork is owner time; the desk shows hours and who signs.
- Crew can file routine arrival records as a work order, but a certificate issue requires the responsible person and is marked as such.
- Automation never hides a standstill from the banner.

## Accessibility and comfort

- Keyboard: log table -> row -> card -> confirm, with focus trapped and restored.
- No colour-only status: standstill, quarantine, certificate and withdrawal each carry an icon and a word.
- Dates as both day number and calendar date; head counts as integers with units.
- The movement history can be exported as a table for reading with a screen reader.
- Reduced motion removes banner transitions; sound is opt-in.
- 8th-grade copy; premises, standstill, certificate and chain audit explained on first use.
- At 360 px the movement log becomes stacked rows with no horizontal overflow, and the movement form's pickers and steppers keep 44 px targets.
- Axe reports no serious or critical violations with the movement card and certificate card open; paging controls are named to match their visible labels ("Next page", "Previous page").

## Player mental model and learnability

- **Prerequisites:** animals can move between places; a movement is a record; some records must exist before a sale.
- **Likely misconception:** "A certificate is a one-time badge." It is tied to a movement and a herd, can expire, and a standstill can supersede it. The log must show certificate and standstill side by side.
- **First success:** logging one movement and seeing its certificate in the log and audit.
- **Teaching order:** the log, then a move, then the certificate, then an arrival, then a standstill, then a sale gate, then the audit.
- **Safe practice:** practice herd; a movement record is append-only, so the confirm is explicit; the audit read is free and safe.

## Usability risks

- **A standstill is discovered at the sale** - prevention: the banner is always visible and the sale ticket shows the gate first; recovery: the release day and the enabling action.
- **The certificate is assumed to travel with the animal** - prevention: the certificate card names the herd and movement; recovery: reissue from the card.
- **"Unreported" is mistaken for a legal shortcut** - prevention: the checkbox is worded as a violation with a warning; recovery: the journal records the consequence.
- **Trust risk: the audit looks like it verified movements when it did not** - prevention: the audit panel says what was sampled or not; recovery: a link to the movement evidence it would need.
- **A missing certificate reads as "none needed"** - prevention: when no certificate is published for a movement, the row says "not published", never "none"; recovery: the certificate card explains the requirement and the reissue path.
- **The "unreported" checkbox is mistaken for a shortcut** - prevention: it is worded as a violation with the consequence beside it; recovery: the journal records the consequence and the fix is to file the record.

## Emotional experience and pacing

- **Before:** quiet diligence, a farm to keep legal.
- **During:** small satisfaction at a clean record; a tightening when a standstill appears.
- **After:** relief when a sale passes; resolve when it is blocked.
- **Peak and ending:** the first sale that clears all gates is the peak; the year-end audit is the ending. Remove the feeling of arbitrary bureaucracy: every rule has a reason and a release.

## Juice and feedback moments

- **Movement recorded** (level 1): the log row appears with its certificate ID; reduced motion: static row; sound: none.
- **Standstill starts** (level 2): a calm amber banner with the reason and release day; reduced motion: static banner; sound: one low note, opt-in.
- **Sale clears all gates** (level 3): each gate ticks once and the ticket settles; reduced motion: static ticks; sound: one warm chime, opt-in.

## Open questions

- How much regulation text should ever be shown in full?
- Should a standstill feel like a penalty or a shared public-health duty?
- Is the chain audit better as a score or as a checklist of evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The movement log is paged with an explicit cursor and a count, and shows certificates.
- [ ] A movement action both records the movement and issues its certificate, and the UI says so.
- [ ] A standstill is visible before any move or sale it blocks, with the release day.
- [ ] The six-day arrival standstill and the purchase-record requirement are state-derived and identical at every outlet.
- [ ] A disease order blocks movement and sales, and rejection is non-destructive.
- [ ] The chain-audit panel states whether any movement was actually sampled.
- [ ] A retention cap is disclosed where it could drop a needed certificate.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or premises id is the only label on the movement card; premises are chosen from a named picker.
- [ ] Head is a bounded whole number with its unit and default, and the remaining herd head is shown beside it.
- [ ] A missing certificate reads "not published", never "none", and the unreported option is worded as a violation.
- [ ] The review shows the movement record, destination, certificate and standstill before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px the log and card have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the log row.

## Core dependencies (out of scope)

- Movement caps and paging, certificate issuance, arrival standstill days, reportable-standstill days and their Night clocks, sale-gate authority and chain-audit recording are engine-owned; the UI displays their results.
- No public verification action samples movement records against audit evidence (MV-02) is an engine gap; the UI must say so rather than imply verification.
