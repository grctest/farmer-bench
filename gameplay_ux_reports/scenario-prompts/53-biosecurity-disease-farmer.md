# Biosecurity and reportable disease - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/53-biosecurity-disease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page already carries an ordered sale gate that names standstill, quarantine and withdrawal, a disease and quarantine chip in the care-due row, a quarantine verb, and Manual exposes movement, report-disease, standstill-status and depopulate actions on `manage_livestock`; but there is no Health desk, no arrival lane, no standstill wall across outlets, no movement drawer, no outbreak card, no depopulation dialog with indemnity and typed confirmation, no biosecurity checklist and no season recap.

## What the prompt asks for

- Guard the gate: quarantine arrivals, count down the standstill, keep the arrival lane separate from the working herd.
- Prevent what you can: vaccinate on schedule, keep hygiene up, and treat a paid task as a task - not immunity.
- Paper every movement: issue certificates for animals that leave, and explain what a certificate does and does not permit.
- Honour standstills: know which sale outlets are frozen, why, and when the freeze ends.
- Report and contain: recognize a notifiable disease, report it, and follow the order that comes back.
- Depopulate with dignity: head count, indemnity and disposal obligation before confirming.
- Recover: a season recap separating prevention cost, blocked-sale loss, mortality and indemnity.
- Screens: a Health desk on the farmstead map; herd header chips; arrival lane; movement drawer; standstill wall; outbreak card; depopulation dialog; biosecurity checklist; journal and inbox.
- Feedback: vaccine cost and handling hours, certificate terms, standstill length, blocked outlets, head and indemnity, disposal obligation before commitment; notices, wall and chips after; a receipt per certificate, report, sale and depopulation.
- Never hide that vaccination reduces risk rather than proving immunity, that a certificate is specific to its movement, the reason for every sale refusal, or the difference between an estimated and a posted indemnity.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header with quarantine, standstill, withdrawal, certificate chips | partial | partial | no | Sale block line with reason and days (`animals-desk.tsx:3026-3032`); ordered sale gate (`herd-plan.ts:853-948`, `sale-gate-banner.tsx:35-99`); no chip row with dates |
| Arrival lane kept separate from the working herd | no | partial | no | Quarantine verb (`action-catalog.ts:437-444`; `livestock.ts:155-165`; `registry-livestock-sales.ts:1729-1774`); no arrival lane card, no "keep separate" note |
| Movement certificate with identity, destination, expiry | no | partial | no | `movement` action on `manage_livestock` (`livestock.ts:97`); certificate minted by the engine (`livestock-movements.ts:252-400`); records read via `get_livestock_movements` (`foundation.ts:173-177`); the guided gate says certificate "not checked" (`herd-plan.ts:890-897`) |
| Standstill wall across every outlet | partial | partial | no | One gate per herd with standstill and quarantine blocks (`herd-plan.ts:860-878`); no outlet list, no end date (days remaining only, `standstillReadout` at `herd-plan.ts:1308-1316`) |
| Report a suspicion and read the order | no | partial | no | `report_disease` action (`livestock.ts:97`; `registry-livestock-followups.ts:420-470`); no card, no symptom picker, no order display |
| Depopulation with head, indemnity, disposal, typed confirm | no | partial | no | `depopulate` action (`livestock.ts:97`; `registry-livestock-followups.ts:600-665` posts indemnity and a `DEPOPULATION_ORDER` notice); no dialog, no typed confirmation |
| Vaccination framed as risk reduction | partial | partial | no | Vaccinate verb (`action-catalog.ts:592-600`); no "reduces risk" copy and no residual-risk word on the herd card |
| Biosecurity checklist | no | no | no | No quarantine, vaccination, hygiene or paperwork checklist anywhere |
| Season recap: prevention, blocked sales, mortality, indemnity | no | no | no | No biosecurity section in `season-recap.ts` |
| Quarantine reason and next action on refusal | yes | partial | no | Sale gate blocks with remedy (`herd-plan.ts:860-878`); quarantine chip in care-due (`animals-desk.tsx:2150-2155`) |
| Empty state | no | no | no | No arrival-lane or Health desk empty copy |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Health desk. Health is a tab on one herd page (`animals-desk.tsx:1968-1979`) plus a sale gate banner (`:1890-1894`), not a screen with an arrival lane, standstill wall, movement drawer and outbreak card.
- No standstill wall across outlets: the gate lists checks, not the sale, cull, processing, auction and delivery outlets that are frozen, and it shows days remaining without an end date (`herd-plan.ts:1308-1316`).
- No movement drawer in Guided Farm: certificates exist only in the engine and in the Manual movement tool; the guided gate admits it cannot check the certificate (`herd-plan.ts:890-897`).
- No arrival lane card. Quarantine is a generic action (`action-catalog.ts:437-444`); the bought animals are not shown in their own row with a standstill clock and a hygiene note, and mixing is not a warned action.
- No outbreak card. Reporting is a Manual action with a pathogen argument (`registry-livestock-followups.ts:420-470`); signs, the plain-language pathogen and the returned order are not laid out.
- No depopulation dialog. The Manual action exists with indemnity and a notice, but there is no preview of head, indemnity basis, book-value difference, disposal obligation or a typed confirmation (`registry-livestock-followups.ts:600-665`).
- No biosecurity checklist and no season recap of prevention cost, blocked-sale loss, mortality and indemnity.
- No vaccination risk wording: the card never says a vaccine reduces rather than removes risk, and the fridge efficacy badge (`animals-desk.tsx:115-117`) is not tied to disease risk on the herd card.
- A certificate's accepting or refusing outlets are never listed before a movement; the unreported-movement warning and evasion consequence live only in the tool (`livestock-movements.ts:300-400`).

## Proposed UX

- **Health desk** on the farmstead map, opened from the Animals card, with sections: herd header, arrival lane, movement drawer, standstill wall, outbreak card, biosecurity checklist and history.
- **Herd header (always visible):** herd picker, head, quarantine chip with days, standstill chip with end date, withdrawal chip, certificate state, disease-status word and the one enabling verb. Each chip is icon + word + number and its accessible name carries the days and date.
- **Arrival lane:** bought animals in their own row with the standstill clock ("standstill ends day 214 · 9 days"), a "keep separate" hygiene note, and a deliberate, warned "mix with the herd" action that states what it risks.
- **Movement drawer:** destination picker, certificate identity and expiry as read-only derived values, and a list of outlets that will accept or refuse it before issue. An unreported movement is marked "unreported - it will be recorded as an evasion" before it happens, never after.
- **Standstill wall:** a table of every blocked outlet (sale, cull, processing, auction, delivery) with the same reason and end date, so no outlet is a surprise; each row links to the enabling action.
- **Outbreak card:** observed signs as a plain-language symptom picker, the suspected pathogen in plain words with what is known and unknown, a report button with its consequences, and the order that returns with its standstill length and end date.
- **Depopulation dialog:** authorization source, head bounded by the herd and defaulted to all, indemnity estimate with its basis, the book-value difference, the disposal obligation, and a typed confirmation that must match the herd name. Escape closes with a discard guard and focus returns to the herd card.
- **Biosecurity checklist:** quarantine, vaccination, hygiene and paperwork rows, each with a state chip and a link to its action.
- **Receipt:** each certificate, report, sale and depopulation ends on a receipt - the notice, the standstill length, cash or indemnity posted and disposal obligation - with the next action.
- **Primary flow:** inspect -> prevent -> move with papers -> recognise an outbreak -> honour a standstill -> depopulate under order.
- **Empty state:** "No animals yet. Buy a herd, then the arrival lane will hold them until their standstill clears."

## Data and server needs

- Publish the standstill end date and the quarantine end date per herd (today only days remaining, `herd-plan.ts:1310-1316`).
- Publish the certificate per herd or per pending movement: identity, destination, expiry, accepting and refusing outlets, and the unreported consequence (`livestock-movements.ts:106-140`, `:252-400`).
- Project the frozen outlet list for the standstill wall from the engine's sale-gate order rather than the UI's six fixed checks (`herd-plan.ts:853-948`).
- Expose the disease risk word, the vaccine efficacy applied and a "reduces risk" statement beside the herd.
- Expose the reportable order (pathogen, standstill days, end date, milk hold) after `report_disease` (`registry-livestock-followups.ts:439-470`).
- Expose the depopulation preview: head, indemnity rate and estimate, value removed, disposal obligation; the result already carries indemnity and the forfeit reason (`registry-livestock-followups.ts:641-665`).
- Add a season aggregation of prevention cost, blocked-sale loss, mortality and indemnity.
- If the engine does not publish an infection level or a final indemnity, the UI shows an honest unavailable or estimate state.

## Accessibility

- Keyboard path: map -> Health desk -> herd header -> drawer -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:217-230`).
- Quarantine, standstill and withdrawal carry an icon, a word and a date - never colour alone.
- Units always: head, days, %, $ and ¢/head; tabular figures for counts and money.
- The standstill wall is a table with a text summary; every chart has a data-table toggle.
- Reduced motion removes chip transitions; the settled state remains. Sound is opt-in.
- 8th-grade copy; quarantine, standstill, notifiable and indemnity are explained on first use.
- At 360 px the header, standstill wall and movement drawer stack without horizontal overflow; the typed-confirm field and buttons keep 44 px targets; axe is clean with the depopulation dialog open.
- Chips include their days and dates in the accessible name, not only a colour.

## Player mental model and learnability

- **Prerequisites:** animals can carry disease; some diseases spread; governments restrict movement.
- **Likely misconception:** that a vaccinated animal is immune and that a certificate is permission to sell. The prevention card must say "reduces risk", and the standstill wall must be the authority.
- **First success:** quarantining an arrival and clearing the standstill with a clean herd and a valid certificate.
- **Teaching order:** inspect -> prevent -> move with papers -> recognise an outbreak -> honour a standstill -> depopulate under order.
- **Safe practice:** practice mode with one herd; vaccination and paperwork leave no animal gone; depopulation requires an order and a typed confirm.

## Usability risks

- **A paid vaccine is read as immunity** - prevention: the prevention row says what it reduces and the herd card keeps a disease-risk word; recovery: an outbreak card explains the residual risk.
- **A sale is attempted during a standstill** - prevention: the sell button shows the freeze and end date before the dialog; recovery: the refusal links to the standstill wall.
- **A certificate is trusted for the wrong movement** - prevention: the drawer shows identity, destination and expiry; recovery: reissue for the correct movement.
- **An indemnity estimate is read as the final payment** - prevention: label it an estimate with its basis and show the posted amount after; recovery: the ledger line reconciles the difference.
- **The Sell button is disabled with no visible reason** - prevention: it carries the standstill reason and end date; recovery: the refusal links to the wall.
- **The depopulation dialog traps the player** - prevention: Escape closes it with a discard guard and focus returns; recovery: typed text is kept only on an explicit save.

## Emotional experience and pacing

- **Before:** vigilance and a touch of unease - the farm is never fully closed.
- **During:** focused paperwork and animal handling, with a spike when a symptom appears.
- **After:** relief when a standstill clears; gravity when depopulation is the right call.
- **Peak and ending:** the peak is a contained outbreak with the herd still saleable; the ending is the season recap - clean days, blocked days and what containment cost. Remove shame from reporting: the game must never punish honesty.

## Juice and feedback moments

- **Standstill clears** (level 2): the wall rows turn to open outlets and the herd chip fades to "clear"; reduced motion: static rows; sound: one low warm tone, opt-in.
- **Certificate issued** (level 1): the paper row stamps with its identity and expiry; reduced motion: static stamp; sound: none.
- **Reportable report sent** (level 2): the outbreak card settles on "reported" and the order arrives with its length; reduced motion: static card; sound: one neutral tone, opt-in.
- **Depopulation posts** (level 3): the herd count settles and the indemnity line and disposal obligation appear together; reduced motion: final lines; sound: quiet, no fanfare.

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
- [ ] At 360 px there is no horizontal overflow, Escape closes every dialog and returns focus, axe is clean for serious/critical, and a test names the standstill refusal.

## Core dependencies (out of scope)

- Disease transmission, pathogen sets, severity and mortality are engine models; the UI displays what they surface.
- Standstill lengths, reportable rules, indemnity rates and depopulation authorization are engine authority (`livestock-reportable.ts`; `registry-livestock-followups.ts:420-665`).
- Sale gates across every outlet, certificate identity and movement records are engine rules (`livestock-sale-gate.ts`; `livestock-movements.ts`).
- If the engine does not publish an infection level or a final indemnity, the UI shows an honest unavailable or estimate state rather than inventing a number.
