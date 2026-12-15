# Certification premium - gameplay UX prompt

> Adapted from `prompts/sales-prompts/23-certification-premium-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Earn the little green seal on your grain - apply, pass the inspector's visit, and watch premium buyers open their doors - while knowing one failed audit can take it all away.

## Goals

- Make certification a story with stages: apply, transition, audit, certified, and (on failure) revoked.
- Show the premium on real sale quotes, and remove it honestly after a failed audit.
- Teach that certification is both a price multiplier and a key to premium channels.
- Make the transitional period understandable: what the player may call their product, and what they may not.
- Make the audit fair and legible: what the inspector checks, what the player can fix first, and what happens after a failure.

## Where it appears

- **Guided Farm:** a Certification card in the farm state column; a "Certification inspector" event card; a premium chip on sale previews; the Market board's certified-channel section.
- **Manual:** the certification application and dossier panel, the audit readout, and the sale form's certification field.
- **AI cockpit:** the model's application, compliance fixes, audit decisions and the price difference on certified versus uncertified sales.

## Core loop

1. **Notice** the Certification card: status, next milestone and days remaining in transition.
2. **Choose** to apply, fix a compliance gap, or schedule the audit.
3. **Confirm** the application fee and the audit window with a checklist of what will be inspected.
4. **See** the audit result: pass with a premium, conditional with fixes, or fail with revocation.
5. **React:** repair the finding and reapply, or sell through the premium channel while the certificate is live.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Apply for certification | Certification card > Apply | Programme | Opens a transition, charges the fee and shows requirements |
| Review dossier | Certification card > Dossier | - | Checklist of practices, records and evidence |
| Schedule audit | Certification card > Schedule | Date, inspector | Books an audit window with a readiness score |
| Read audit result | Inbox > audit report | - | Pass, conditional or fail with findings |
| Sell certified | Market > certified channel > Sell | Lot, buyer | Quote includes the certification premium |
| Reapply after failure | Certification card > Reapply | Programme | Starts a new transition after the revocation is shown |
- **Control specificity:** Apply picks the programme from a list with the fee and transition length on each option; Schedule bounds the audit date to the allowed window with the readiness score beside it; the confirm stays disabled until the fee is acknowledged, with that reason written out.

## Screens and panels

- **Certification card:** programme name, status pill (Applying, Transitional, Certified, Suspended, Revoked), progress timeline, premium estimate and next action button.
- **Dossier drawer:** requirements grouped as practices, records and evidence, each with met/unmet chips and a "fix this" link.
- **Audit dialog:** the inspector's checklist, a readiness meter, and a clear "this may revoke your certificate" warning.
- **Audit report:** findings ranked by severity, what passed, what failed and the premium that is now lost or retained.
- **Sale preview:** a certification line with the multiplier applied, or a "no premium - certificate revoked" note.
- **Empty state:** "No certification yet. Certified channels pay more but ask more of your farm."

## Feedback and consequences

- **Before commitment:** application fee, transition length, audit date, likely premium and channel access.
- **After commitment:** status change, journal entry, inbox report, and premium chips added or removed on every relevant sale.
- **Warnings:** "Transition ends in 12 days", "Audit in 3 days - 2 requirements unmet", "A failed audit revokes your certificate immediately", "This channel requires certification".
- **Honesty rule:** a premium is never shown on a sale preview when the certificate is not active.
- **The deal before commitment:** the audit dialog shows the fee, the window, the readiness score and the revocation warning as part of the deal - not a modal surprise after the player has confirmed.
- **The report is the receipt:** the audit ends in an in-dialog report (pass/conditional/fail, findings with fix links, the premium retained or lost, Reapply when failed) rather than a seal that only lands on the card.

## Progression and unlocks

- **New player:** the card appears after the first grain sale with a guided "What is certification?" lesson.
- **Mid game:** transitional status and the first audit; premium channels unlock while certified.
- **Later:** multi-programme certification, renewal cycles and AI cockpit comparison of certified versus uncertified seasons.

## Failure and recovery

- "The audit failed: record-keeping was incomplete." -> "Review findings" -> "Reapply after the revocation period".
- "Your certificate was revoked; premium channels are closed." -> a list of the affected buyers and the uncertified alternative.
- "This lot is transitional and cannot be sold as certified." -> "Sell as transitional" with its own honest label.
- The audit failure stays visible on the card and in the journal until a reapplication succeeds.

## Workers and automation

- Record-keeping and inspector prep are chores; the crew panel can show a "Certification paperwork" work order with coverage.
- Workers can keep the dossier evidence current, but the audit itself is the player's decision.
- In AI mode the cockpit shows whether the model spent on compliance before or after the audit.

## Accessibility and comfort

- Keyboard path: Certification card > Apply/Schedule > dialog > confirm.
- Status uses text + icon + shape; timeline stages are readable as a numbered list.
- The dossier checklist is a real list, not a color-coded grid.
- Premium amounts show as money and as a percentage with the base price beside them.
- Reduced motion disables the seal-stamp animation.
- At 360 px the certification card and dossier have no horizontal overflow, and apply/schedule controls are 44 px.
- With the audit dialog open axe reports no serious/critical violations; the status pill's name matches its visible text ("Transitional"), and the timeline is read as an ordered list of steps.

## Player mental model and learnability

- **Prerequisites:** the student can read a sale quote, knows buyers can require standards, and understands a certificate has a status.
- **Likely misconception:** certification is a one-time badge that permanently raises the price. It can be suspended or revoked after a failed audit, and the premium disappears with it.
- **First success:** apply to a programme, work the dossier checklist, schedule and pass an audit, then sell one lot on a certified channel with the premium line on the quote.
- **Teaching order:** what certification is, apply and pay the fee, transitional labeling, audit readiness, pass or fail, premium on the quote, revocation and reapply.
- **Safe practice:** a guided lesson after the first grain sale; the audit dialog states what will be inspected; a practice dossier shows unmet requirements with fix links.

## Usability risks

- **Selling a transitional lot as certified** - prevention: the transitional label sits on the lot and the sale form; recovery: "Sell as transitional" with its own honest label.
- **Booking an audit with unmet requirements** - prevention: the readiness score and unmet chips in the dossier; recovery: a "fix this" link per requirement and a reschedule option.
- **Assuming the premium survives a failed audit** - prevention: the audit dialog warns "failure may revoke" before confirm; recovery: a revocation banner, the affected-buyer list and a reapply path.
- **Trusting the premium estimate as guaranteed** - prevention: the estimate is labeled and separated from the multiplier applied at settlement; recovery: the sale preview shows the active multiplier or "no premium - certificate revoked".
- **A disabled Schedule audit with no visible reason** - prevention: when the dossier is incomplete, the button states which requirements are unmet and the readiness score; recovery: each unmet chip has a fix link and the audit can be rescheduled.
- **A missing date read as no deadline** - prevention: an unscheduled audit or unset renewal shows "not scheduled", never today's date; recovery: the card's next action offers to book it.

## Emotional experience and pacing

- **Before:** aspiration with a little wariness about the paperwork.
- **During:** focus while assembling the dossier; tension at the audit.
- **After:** pride when the seal is granted; honest disappointment on failure with a clear reapply path.
- **Peak and ending:** the audit result is the peak; the first certified sale quote with the premium line is the ending. Remove opaque rejection: every finding points to a fixable requirement.

## Juice and feedback moments

- **Seal stamp on a pass** (level 3): the seal stamps onto the certification card and the status pill flips to Certified; reduced motion: pill change with text; sound: a stamp thump, opt-in.
- **Premium chip on sale preview** (level 1): the certification line and multiplier appear beside the base price; reduced motion: same; sound: none.
- **Audit readiness meter** (level 1): the meter moves as requirements are met; reduced motion: numeric readiness; sound: none.
- **Revocation** (level 2): the seal greys out with the finding that caused it, not a red alarm; reduced motion: static state; sound: none.

## Open questions

- Should the first audit be passable from the dossier alone, or does it need one deliberate near miss to teach revocation?
- Do students distinguish "transitional" from "certified" without a comparison example?
- Is the premium better taught as a percentage or as dollars on a typical load?

## Acceptance criteria

- [ ] A player can apply, progress through transition, pass an audit and sell certified without reading a tool name or JSON.
- [ ] The premium appears on a sale quote only while the certificate is active.
- [ ] A failed audit visibly revokes the certificate and removes the premium from the next sale.
- [ ] Premium channels are shown as closed after revocation, not merely relabeled.
- [ ] Transitional product is labeled clearly and cannot be sold as fully certified.
- [ ] The audit dialog warns that failure may revoke before the player confirms.
- [ ] Every finding in the audit report points to a fixable requirement.
- [ ] The result appears in the journal and inbox and links back to the certification card.
- [ ] The premium multiplier on a sale quote is the one active at settlement; a revoked certificate shows "no premium" with the finding that caused it.
- [ ] The audit dialog shows the fee, window, readiness score and revocation warning before Confirm, and ends in a report receipt with fixable findings.
- [ ] Every date and money field is bounded, formatted and labelled; a missing date reads "not scheduled", never today.
- [ ] At 360 px the certification card and dossier have no horizontal overflow, targets are 44 px, and axe is clean with the audit dialog open.
- [ ] A test names that a failed audit removes the premium from the next sale preview.

## Core dependencies (out of scope)

- Audit scoring, transition periods, renewal timing and the premium percentages are engine and catalog calibration.
- Which channels require which certification is catalog truth.
- Compliance evidence requirements come from the compliance system; the UI presents the checklist.
