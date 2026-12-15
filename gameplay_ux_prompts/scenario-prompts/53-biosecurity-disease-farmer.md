# Biosecurity and reportable-disease farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/53-biosecurity-disease-farmer.md`. Focus: the Guided Farm experience of quarantine, movement papers, standstills and outbreak response over a full season.

## Player fantasy

You are the calm person at the gate. Nothing enters your farm without a paper trail, and if something does get in, you are the one who spots it, reports it and contains it before it spreads. The fantasy is responsibility without panic: a clean herd, an honest clipboard, and the judgment to know when to depopulate and when to hold.

## Goals

- **Guard the gate**: quarantine arrivals, see the standstill count down, and keep the quarantine lane separate from the working herd.
- **Prevent what you can**: vaccinate on schedule, keep barn hygiene up, and treat a paid task as a task - not as immunity.
- **Paper every movement**: issue certificates for animals that leave, and understand what a certificate does and does not permit.
- **Honour standstills**: know which sale outlets are frozen, why, and when the freeze ends.
- **Report and contain**: recognize a notifiable disease, report it, and follow the order that comes back.
- **Depopulate with dignity**: when ordered, see the head count, the indemnity and the disposal obligation before confirming.
- **Recover**: a season recap that separates prevention cost, blocked-sale loss, mortality and indemnity.

## Where it appears

- **Guided Farm:** a Health desk on the farmstead map; a herd header with quarantine, standstill, withdrawal and certificate chips; an arrival lane card; a movement paperwork drawer; a standstill wall; an outbreak investigation card; a depopulation dialog; a biosecurity checklist; suggestion cards and journal/inbox lines.
- **Manual:** the livestock and herd-health tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a herd view of inspection calls, standstill state changes and rejected movement codes - brief here.

## Core loop

1. **Notice** the herd header: quarantine days, standstill end date, withdrawal chip, missing certificate, any symptom or mortality rise, and the next enabling action.
2. **Choose** to inspect, vaccinate, issue a movement certificate, report a suspicion, honour a standstill, or depopulate under an order.
3. **Confirm** after a preview that names cost, head count, standstill length, blocked outlets, and the indemnity or clawback terms.
4. **See** the result: a notice in the inbox, the standstill wall updated, cash or government payment posted, and the herd card changed.
5. **Plan** the next vaccination or movement on the calendar, with the season recap as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect the herd | Health desk > Herd | Herd | Disease, quarantine, standstill, certificate and withdrawal reads with the next action |
| Vaccinate | Health desk > Prevention | Herd, vaccine | A paid task and a schedule entry; the card shows what it does and does not guarantee |
| Issue movement papers | Health desk > Movement | Herd, destination | A certificate with identity and terms; unreported movement carries exposure and fines |
| Report a suspicion | Health desk > Outbreak | Herd, symptom | A reportable review that can return a standstill order |
| Check standstill | Health desk > Standstill | Herd or outlet | The frozen outlets, the reason, the end date and the enabling action |
| Depopulate under order | Health desk > Outbreak > Depopulate | Herd, head, reason | Remaining head removed, indemnity posted, disposal obligation left behind |
| Sell or process | Health desk > Sell | Herd, head, buyer | A sale that every gate must clear first; the ticket names any refusal |

- **Movement certificate:** herd and destination are pickers; the certificate identity and expiry are read-only derived values shown before issue, and the outlets that will accept it are listed.
- **Report a suspicion:** the symptom is a picker of plain-language signs, and the herd is preselected from the header rather than typed.
- **Depopulate:** head is bounded by the herd count and defaults to all; the typed confirmation must match the herd name, and the indemnity estimate is labelled with its basis.

## Screens and panels

- **Herd header (always visible):** head count, quarantine chip with days, standstill chip with end date, withdrawal chip, certificate state, disease status word, and the one enabling verb.
- **Arrival lane:** newly bought animals in their own row, the standstill clock, and a "keep separate" hygiene note; mixing is a deliberate, warned action.
- **Movement drawer:** destination, certificate identity, expiry, and the outlets that will accept or refuse it; an unreported movement is marked before it happens.
- **Standstill wall:** every blocked outlet (sale, cull, processing, auction, delivery) with the same reason and end date, so no outlet is a surprise.
- **Outbreak card:** observed signs, the suspected pathogen in plain language, the report button, and the order that returns - with its standstill length.
- **Depopulation dialog:** authorization source, head count, indemnity estimate with its basis, disposal obligation, and a typed confirmation for a grave action.
- **Biosecurity checklist:** quarantine, vaccination, hygiene and paperwork rows, each with a state and a link.
- **Empty state:** "No animals yet. Buy a herd, then the arrival lane will hold them until their standstill clears."

## Feedback and consequences

- **Before commitment:** vaccine cost, animal handling hours, certificate terms, standstill length, blocked outlets, depopulation head count and indemnity, and the disposal obligation.
- **After commitment:** notices in the inbox, the standstill wall and herd chips update, cash or government payment posts once, and the journal line names the action in plain language.
- **Warnings:** arrival standstill active, quarantine still on, withdrawal active, missing certificate, a reportable suspicion, and a mortality rise.
- **Never hide:** that vaccination reduces risk rather than proving immunity, that a certificate is specific to its movement, the reason for every sale refusal, or the difference between an estimated indemnity and the posted amount.
- **In-dialog receipt:** each certificate, report, sale and depopulation ends on a receipt - the notice, the standstill length, the cash or indemnity posted and the disposal obligation - with the next action.
- **Deal visible before commitment:** the depopulation dialog shows head, indemnity estimate with basis, the book-value difference and the disposal obligation before the typed confirm; the movement drawer shows accept or refuse per outlet before issue.

## Progression and unlocks

- **New player:** one herd and one arrival; "Quarantine the arrival" -> "Issue the first certificate" -> "Clear a standstill".
- **Mid game:** vaccination programme, movement permits, a reportable suspicion and the standstill wall.
- **Later:** multiple herds and cohorts, depopulation and recovery, and the season recap across a year boundary.

## Failure and recovery

- "These animals are still in arrival standstill (3 days)." -> Keep them in the arrival lane; the card shows the date.
- "This movement has no certificate. If it leaves, it is unreported." -> Issue papers or hold the animals.
- "A notifiable disease is suspected. Every outlet is frozen until you report." -> Open the outbreak card and report.
- "Depopulation requires a disease order. None is active." -> Read the outbreak card; do not improvise.
- "The indemnity is less than the herd's book value." -> Show the difference before confirming.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Vaccination and inspection are assignable work orders; the crew panel shows who is trained and what is skipped when nobody is free.
- The vet appears as a paid visit with a report; the herd card links to the report rather than hiding it in the journal.
- A standstill is not automated away: the wall stays until the engine date clears it, and the player sees the remaining days.

## Accessibility and comfort

- Full keyboard path: map -> Health desk -> herd header -> tab or drawer -> dialog -> confirm; focus is trapped in dialogs and restored on close.
- Quarantine, standstill and withdrawal carry an icon, a word and a date - never color alone.
- Units always: head, days, %, $ and ¢/head; tabular figures for counts and money.
- The standstill wall is a table with a text summary; every chart has a data-table toggle.
- Reduced motion removes chip transitions; the settled state remains. Sound is opt-in.
- 8th-grade copy; "quarantine", "standstill", "notifiable" and "indemnity" are explained on first use.
- At 360 px the herd header, standstill wall and movement drawer stack without horizontal overflow; the typed-confirm field and buttons keep 44 px targets, and axe reports no serious/critical violations with the depopulation dialog open.
- Quarantine, standstill and withdrawal chips include their days and dates in the accessible name, not only a colour.

## Player mental model and learnability

- **Prerequisites:** the student knows animals can carry disease, that some diseases spread, and that governments restrict movement.
- **Likely misconception:** that a vaccinated animal is immune, and that a certificate is a permission to sell. The prevention card must say "reduces risk", and the standstill wall must be the authority.
- **First success:** quarantining an arrival and clearing the standstill with a clean herd and a valid certificate.
- **Teaching order:** inspect -> prevent -> move with papers -> recognize an outbreak -> honour a standstill -> depopulate under order.
- **Safe practice:** practice mode with one herd; vaccination and paperwork are reversible in the sense that no animal leaves; depopulation requires an order and a typed confirm.

## Usability risks

- **A paid vaccine is read as immunity** - prevention: the prevention row says what it reduces and the herd card keeps a disease-risk word; recovery: an outbreak card explains the residual risk.
- **A sale is attempted during a standstill** - prevention: the sell button shows the freeze and the end date before the dialog; recovery: the refusal links to the standstill wall.
- **A certificate is trusted for the wrong movement** - prevention: the drawer shows the certificate identity, destination and expiry; recovery: reissue for the correct movement.
- **An indemnity estimate is read as the final payment** - prevention: label it an estimate with its basis and show the posted amount after; recovery: the ledger line reconciles the difference.
- **The Sell button is disabled with no visible reason** - prevention: it carries the standstill reason and end date before it is pressed; recovery: the refusal links to the standstill wall.
- **The depopulation dialog traps the player** - prevention: Escape closes it with a discard guard and focus returns to the herd card; recovery: the typed text is kept only on an explicit save.

## Emotional experience and pacing

- **Before:** vigilance and a touch of unease - the farm is never fully closed.
- **During:** focused paperwork and animal handling, with a spike when a symptom appears.
- **After:** relief when a standstill clears; gravity when depopulation is the right call.
- **Peak and ending:** the peak is a contained outbreak with the herd still saleable; the ending is the season recap - clean days, blocked days, and what containment cost. Remove shame from reporting: the game must never punish honesty.

## Juice and feedback moments

- **Standstill clears** (level 2): the wall rows turn to open outlets and the herd chip fades to "clear"; reduced motion: static rows; sound: one low, warm tone, opt-in.
- **Certificate issued** (level 1): the paper row stamps with its identity and expiry; reduced motion: static stamp; sound: none.
- **Reportable report sent** (level 2): the outbreak card settles on "reported" and the order arrives with its length; reduced motion: static card; sound: one neutral tone, opt-in.
- **Depopulation posts** (level 3): the herd count settles, the indemnity line and the disposal obligation appear together; reduced motion: final lines; sound: quiet, no fanfare.

## Open questions

- How much hidden infection should the player see before a symptom appears?
- Should an unreported movement be tempting, or always clearly a bad idea?
- Is indemnity a teaching tool for insurance, or a distraction from containment?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every sale outlet shows the same standstill reason and end date.
- [ ] A certificate shows its identity, destination and expiry, and an unreported movement is warned before it happens.
- [ ] Vaccination is described as risk reduction, never as immunity.
- [ ] A reportable suspicion freezes the outlets until it is reported, and the order that follows is inspectable.
- [ ] Depopulation shows authorization, head count, indemnity basis and disposal obligation before a typed confirm.
- [ ] Quarantine and withdrawal are visible on the herd header with days remaining.
- [ ] Any value the engine does not publish - a hidden infection level, a future standstill date - shows an honest unavailable state.
- [ ] Herds, destinations and symptoms are pickers; no raw id or tool name appears on the Health desk.
- [ ] Head is bounded by the herd and defaults to all, and the typed confirmation matches the herd name.
- [ ] The depopulation preview shows head, indemnity estimate with basis and disposal obligation before confirm, and the receipt posts the final amount.
- [ ] A certificate shows its identity, destination, expiry and accepting outlets before issue.
- [ ] At 360 px there is no horizontal overflow, Escape closes every dialog and returns focus, axe is clean for serious/critical, and a test names the standstill refusal.

## Core dependencies (out of scope)

- Disease transmission, pathogen sets, severity and mortality are engine models; the UI displays what they surface.
- Standstill lengths, reportable rules, indemnity rates and depopulation authorization are engine authority.
- Sale gates across every outlet, certificate identity and movement records are engine rules.
- If the engine does not publish an infection level or a final indemnity, the UI shows an honest unavailable or estimate state rather than inventing a number.
