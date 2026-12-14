# Biosecurity and reportable-disease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/53-biosecurity-disease-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - quarantine is a real guided action with a plain hint, the engine has standstills, movement certificates, reportable orders, indemnity and a full sale gate, and the Animals desk shows withdrawal clocks and herd alerts, but the standstill and disease state never reach the herd header or the Sell tab, and there is no arrival lane, movement drawer, standstill wall, outbreak card, depopulation dialog or biosecurity checklist.

## What the prompt asks for

- Guard the gate: quarantine arrivals, watch the standstill count down, keep the quarantine lane separate from the working herd.
- Prevent what you can: vaccinate on schedule, keep barn hygiene up, and treat a paid task as a task - not as immunity.
- Paper every movement: issue certificates for animals that leave and understand what a certificate does and does not permit.
- Honour standstills: know which sale outlets are frozen, why, and when the freeze ends.
- Report and contain: recognise a notifiable disease, report it, and follow the order that comes back.
- Depopulate with dignity: when ordered, see head count, indemnity and disposal obligation before confirming.
- Recover: a season recap that separates prevention cost, blocked-sale loss, mortality and indemnity.
- A Health desk, a herd header with quarantine/standstill/withdrawal/certificate chips, an arrival lane, a movement drawer, a standstill wall, an outbreak card, a depopulation dialog and a biosecurity checklist.
- Warnings for arrival standstill, quarantine, withdrawal, missing certificate, reportable suspicion and a mortality rise.
- Keyboard path, non-colour status with words and dates, units, standstill table with a text summary, reduced motion, opt-in sound and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header chips: quarantine days, standstill end, withdrawal, certificate state, disease word, enabling verb | no | no | no | `animals-desk.tsx:630-644` header is id plus species; desk chips `903-913` count herds/head/species/capacity; withdrawal appears only inside the Health tab (`711-721`) |
| Arrival lane with standstill clock and keep-separate note | no | no | no | `quarantine` action `action-catalog.ts:264-271` with hint `hints.ts:28-29`; `quarantineHerd` (`registry-livestock-sales.ts:1726-1780`) defaults 14 days and caps at 90 (`1723-1724`); no lane card or clock |
| Movement paperwork drawer with certificate identity, expiry and accepting outlets | no | partial | no | `manage_livestock` movement verb (`livestock.ts:97`); `movementReport` (`livestock-movements.ts:793-830`); certificate and standstill gate (`245-320`); no dedicated UI |
| Standstill wall naming every blocked outlet, the reason and the end date | no | no | no | `observe.ts:1345-1348` publishes standstill on the herd; the sale gate returns `STANDSTILL_BLOCK` (`livestock-sale-gate.ts:530-532,619-621`); `herd-plan.ts:625-652` blocks only withdrawal; `glossary.ts:185-198` is the only player-facing explanation |
| Outbreak card with signs, plain-language pathogen, report button and returned order | partial | partial | no | Disease state in `desks.readiness.herdCare` (`observe.ts:1634-1638`, `2811-2814`); `report_disease` verb; vet script `animal-care.ts:1511`; diagnostics `herd-health.ts:54-132`; no card reads any of it |
| Depopulation dialog with authority, head, indemnity basis, disposal and typed confirm | partial | partial | no | `euthanize_livestock` (`animal-care.ts:1581`); `depopulate` verb (`livestock.ts:97`); indemnity rate `livestock-reportable.ts:48-52`; no typed confirm or indemnity display |
| Biosecurity checklist: quarantine, vaccination, hygiene, paperwork | partial | partial | no | `schedule_health_programme` action `action-catalog.ts:394-402`; `get_herd_health_status` `herd-health.ts:134-165`; no checklist |
| Vaccination described as risk reduction, never immunity | partial | partial | no | `husbandry-vaccinate` `action-catalog.ts:354-362`; the action label and form never state what vaccination does or does not guarantee |
| Sale gate across every outlet with the same reason | partial | partial | partial | Engine gate is authoritative; the UI banner (`animals-desk.tsx:299-313`) shows withdrawal only; a rejected standstill sale is explained by `outcome-banner.tsx:179-191` through `language.ts`, which has no `STANDSTILL_BLOCK` entry (`3-30`) and so falls back to word-splitting (`32-38`) |
| Warnings: arrival standstill, quarantine, withdrawal, missing certificate, suspicion, mortality rise | partial | partial | no | `herd-plan.ts:573-600` herd alerts; `entity-choices.ts:97-108` flags only top-level fields such as `quarantined`; no mortality-rise or suspicion warning |
| Season recap: prevention cost, blocked-sale loss, mortality, indemnity | no | no | no | `season-recap.ts:139-163` reports cash, debt, NAV and inventory only |
| Keyboard path, non-colour status, units, standstill table, reduced motion, opt-in sound, 8th-grade copy | partial | partial | partial | Herd tablist arrow keys `animals-desk.tsx:608-626`; focus-trapped dialogs (`action-dialog.tsx:64`); badges carry words; reduced motion `global.css:216-232`; quarantine and biosecurity exist in `glossary.ts` but standstill, indemnity and notifiable do not |
| Empty state for the arrival lane | no | no | no | `animals-desk.tsx:934-935` says "No herds on the farm yet." |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- The most important state is invisible: `HerdObservation.standstill` (`observe.ts:1345-1348`) and `care.disease` are published, and `HerdChoice` (`entity-choices.ts:83-153`) drops both, so the herd card and header cannot show quarantine days, standstill end or the disease word.
- The Sell tab can say "No sale block" while the engine refuses the sale for a standstill: `saleBlock` (`herd-plan.ts:625-652`) scores withdrawal clocks only, and the engine gate returns `STANDSTILL_BLOCK` with `daysRemaining` (`livestock-sale-gate.ts:304,530-532`) that the UI never renders.
- Quarantine is a one-shot form: the guided action has no days input in the guided surface, no end date on the herd, and no link to `standstill_status` (`quarantineHerd` returns `enablingTool` at `registry-livestock-sales.ts:1776-1778`).
- No movement paperwork surface: certificates, destinations, expiry and the outlets that will refuse are in `movementReport` and the gate, not on screen.
- The outbreak and depopulation paths are tool-only, with no plain-language pathogen, no order length, no indemnity basis and no typed confirmation.
- Disease is not routed to the herd flags or suggestions: `suggestions.ts:222-258` watches heat, bedding and withdrawal only.
- `language.ts:3-30` lacks `STANDSTILL_BLOCK`, `QUARANTINE` and movement rejection codes, so rejections read as bare code words.
- No season attribution for prevention cost, blocked sales, mortality or indemnity.

## Proposed UX

- **Health desk (Animals office tab):** a herd selector, then a header of chips - `Quarantine 5d`, `Standstill to day 214`, `Withdrawal 3d`, `Certificate valid`, `Healthy` or the pathogen word - each with an icon, a word and a date, plus the one enabling verb.
- **Arrival lane:** newly bought animals in their own row with the standstill clock, a "keep separate" hygiene note, and a deliberate `Mix with herd` action that is warned and previewed. Quarantine shows the requested days, the cap and the end date before posting.
- **Movement drawer:** destination, certificate identity, expiry, and a list of outlets that will accept or refuse; an unreported movement is marked as such before it happens, with the exposure and fine stated.
- **Standstill wall:** a table of every blocked outlet - sale, cull, processing, auction, delivery - with the same reason and end date, so no outlet is a surprise. Each row links to its enabling action.
- **Outbreak card:** observed signs, the suspected pathogen in plain language, a `Report suspicion` button, and the order that returns with its standstill length, radius and control zone.
- **Depopulation dialog:** authorization source, head count, indemnity estimate with its basis, disposal obligation, and a typed herd id to confirm. The posted amount appears after and reconciles against the estimate.
- **Biosecurity checklist:** quarantine, vaccination, hygiene and paperwork rows, each with a state and a link.
- **Primary flow:** a herd chip shows `Quarantine 5d` -> Health desk -> the arrival lane explains why -> issue a certificate in the movement drawer -> a standstill row blocks the sale -> the standstill wall names the end date -> the sale proceeds the day it clears -> the journal records the movement and the recap attributes it.

## Data and server needs

- Project `HerdObservation.standstill` (`observe.ts:1345-1348`), `care.disease`, `withdrawal` and certificate state into `HerdChoice` and the Herd page (`entity-choices.ts:83-153`, `herd-plan.ts:35-45`).
- Expose `movementReport` (`livestock-movements.ts:793-830`) and the sale-gate block (`livestock-sale-gate.ts:289-332`) with reason, days remaining and enabling tool before the dialog opens.
- Add `STANDSTILL_BLOCK` and the movement rejection codes to `language.ts:3-30`.
- Surface `desks.readiness.herdCare` (disease, due, enabling tool) in the Health desk instead of leaving it unread.
- Publish the indemnity estimate, its rate and the disposal obligation from `livestock-reportable.ts` and the depopulation result.
- Route disease, standstill and fridge-style alerts into `context.alerts` with the herd id so they reach the herd page (`herd-plan.ts:573-600`).

## Accessibility

- Keyboard path: map -> herd tile -> Health desk -> header -> drawer -> dialog -> confirm; focus is trapped in dialogs and restored on close (`action-dialog.tsx:64`).
- Quarantine, standstill and withdrawal carry an icon, a word and a date - never colour alone.
- Units always: head, days, %, $ and ¢/head; tabular figures for counts and money (`game-ui.tsx:89-111`).
- The standstill wall is a table with a text summary; every chart has a data-table toggle.
- Reduced motion removes chip transitions; the settled state remains (`global.css:216-232`). Sound is opt-in.
- 8th-grade copy; quarantine, standstill, notifiable and indemnity explained on first use and added to `glossary.ts`.

## Player mental model and learnability

- **Prerequisites:** animals can carry disease; some diseases spread; governments restrict movement.
- **Likely misconception:** a vaccinated animal is immune and a certificate is permission to sell. The prevention row must say "reduces risk", and the standstill wall must be the authority.
- **First success:** quarantining an arrival and clearing the standstill with a clean herd and a valid certificate.
- **Teaching order:** inspect -> prevent -> move with papers -> recognise an outbreak -> honour a standstill -> depopulate under order.
- **Safe practice:** practice mode with one herd; vaccination and paperwork never remove an animal; depopulation requires an order and a typed confirm.

## Usability risks

- **A paid vaccine is read as immunity** - prevention: the row states what it reduces and the herd card keeps a disease-risk word; recovery: the outbreak card explains residual risk.
- **A sale is attempted during a standstill** - prevention: the sell button shows the freeze and the end date before the dialog; recovery: the refusal links to the standstill wall.
- **A certificate is trusted for the wrong movement** - prevention: the drawer shows identity, destination and expiry; recovery: reissue for the correct movement.
- **An indemnity estimate is read as the final payment** - prevention: label it an estimate with its basis and show the posted amount after; recovery: the ledger line reconciles the difference.
- **Trust risk - "no sale block" on a blocked sale** - prevention: the Sell tab reads the same gate as the engine (`STANDSTILL_BLOCK`, quarantine, certificate), not withdrawal alone; recovery: the gate reason and days remaining in the refusal.

## Emotional experience and pacing

- **Before:** vigilance and a touch of unease - the farm is never fully closed.
- **During:** focused paperwork and animal handling, with a spike when a symptom appears.
- **After:** relief when a standstill clears; gravity when depopulation is the right call.
- **Peak and ending:** the peak is a contained outbreak with the herd still saleable; the ending is the season recap - clean days, blocked days and what containment cost. Remove shame from reporting: the game must never punish honesty.

## Juice and feedback moments

- **Standstill clears** (level 2): the wall rows turn to open outlets and the herd chip fades to `Clear`; reduced motion: static rows; sound: one low warm tone, opt-in.
- **Certificate issued** (level 1): the paper row stamps with its identity and expiry; reduced motion: static stamp; sound: none.
- **Reportable report sent** (level 2): the outbreak card settles on `Reported` and the order arrives with its length; reduced motion: static card; sound: one neutral tone, opt-in.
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

## Core dependencies (out of scope)

- Disease transmission, pathogen sets, severity and mortality are engine models; the UI displays what they surface.
- Standstill lengths, reportable rules, indemnity rates and depopulation authorization are engine authority.
- Sale gates across every outlet, certificate identity and movement records are engine rules.
- If the engine does not publish an infection level or a final indemnity, the UI shows an honest unavailable or estimate state rather than inventing a number.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - The most important state is invisible: `HerdObservation.standstill` (`observe.ts:1345-1348`) and `care.disease` are published, and `HerdChoice` (`entity-choices.ts:83-153`) drops both, so the herd card and header cannot show quarantine days, standstill end or the disease word.
  - The Sell tab can say "No sale block" while the engine refuses the sale for a standstill: `saleBlock` (`herd-plan.ts:625-652`) scores withdrawal clocks only, and the engine gate returns `STANDSTILL_BLOCK` with `daysRemaining` (`livestock-sale-gate.ts:304,530-532`) that the UI never renders.
  - Quarantine is a one-shot form: the guided action has no days input in the guided surface, no end date on the herd, and no link to `standstill_status` (`quarantineHerd` returns `enablingTool` at `registry-livestock-sales.ts:1776-1778`).
  - No movement paperwork surface: certificates, destinations, expiry and the outlets that will refuse are in `movementReport` and the gate, not on screen.
  - The outbreak and depopulation paths are tool-only, with no plain-language pathogen, no order length, no indemnity basis and no typed confirmation.
  - Disease is not routed to the herd flags or suggestions: `suggestions.ts:222-258` watches heat, bedding and withdrawal only.
  - `language.ts:3-30` lacks `STANDSTILL_BLOCK`, `QUARANTINE` and movement rejection codes, so rejections read as bare code words.
  - No season attribution for prevention cost, blocked sales, mortality or indemnity.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
