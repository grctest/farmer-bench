# Vertebrate pest and wildlife control - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/62-vertebrate-pest-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk lists installed wildlife controls with efficacy, days left, habituation and damage, and the engine already publishes noisy scouting, a control catalogue, economic thresholds and complaint alerts, but there is no field wildlife card, scouting sheet, control catalog, matched install dialog, control timeline, complaint card or protected-versus-unprotected season view.

## What the prompt asks for

- **Read the sign:** observed wildlife pressure with a noise range, species hint, observation age and staleness, active controls and their remaining life, and where damage is heading.
- **Know the controls:** per control, the target species, crop coverage, cost, efficacy and duration for exclusion, netting, repellent and rodent profiles.
- **Install deliberately:** preview cost, target match, crop coverage, expected reduction, expiry and the standing consequence, then confirm.
- **Watch decay:** see habituation and expiry, re-scout and re-install before damage returns.
- **Keep the peace:** high-pressure alerts, crop-damage complaints, neighbour standing and what moves it.
- **Measure the defence:** protected versus unprotected fields in yield, sale gates, cash and NAV.
- Screens: field wildlife card, scouting sheet, control catalog, install dialog, control timeline, complaint card, standing panel, season comparison, suggestion cards, journal and inbox lines.
- Never hide that observed pressure is noisy and may lag hidden pressure, that a control suppresses loss rather than creating safety, or the standing effect of a complaint.
- Accessibility: full keyboard path, icon plus word for pressure/control/standing, units (days, %, $, head), a timeline text summary and table view, reduced motion, 8th-grade copy with explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field wildlife card with pressure, noise range, species hint, age | no | no | no | Field projection carries `wildlifeObservation` (`observe-alerts.ts:3479-3516`; `observe.ts:1087-1100`) but `FieldDesk` shows no wildlife hint (`field-desk.tsx:80-96`); no field card in `PestDesk` |
| Installed controls with efficacy, days left, habituation, damage | yes | partial | no | Wildlife controls card (`pest-desk.tsx:625-671`) from `wildlifeControls` (`pest-plan.ts:525-581`); cap text `3 of 4` |
| Dated scouting with fee and species hint | partial | yes | partial | `scout_wildlife` (`tools/registry/wildlife.ts:31-114`); only as a specialist quick action (`action-catalog.ts:1327-1352`; `pest-desk.tsx:229-238`); triage lists wildlife records (`pest-triage-wizard.tsx:24`, `:391`) |
| Control catalog with targets, crop coverage, cost, efficacy, duration | no | partial | no | Catalogue observed (`observe.ts:593-604`) and delivered as `unknown` (`protocol.ts:945-947`; `sessions/observation.ts:646-651`); no component reads it |
| Install dialog with match check, expected reduction, expiry | no | partial | no | `install_wildlife_control` (`tools/registry/wildlife.ts:115-160`) opens the generic `ActionDialog` (`action-dialog.tsx:133-198`) |
| Control timeline with expiry and pressure line | no | no | no | Only a text `daysLeft` chip (`pest-desk.tsx:649-651`); no timeline or calendar entry |
| Neighbour complaint card with field, damage and responses | partial | partial | no | Complaints are counts/hints on Neighbours (`neighbours-desk.tsx:82-83`, `:124-133`); no per-complaint card |
| Standing panel with complaint events | partial | partial | no | Standing strip (`neighbours-desk.tsx:356`) and standings table (`:398-450`); no wildlife complaint history |
| Season comparison, protected vs unprotected | no | no | no | Generic season recap only (`season-recap.tsx:50`); no wildlife comparison |
| Suggestion cards for pressure, staleness, expiry | partial | n/a | no | Pest alert becomes "Scout the field" (`suggestions.ts:156-173`); other alerts collapse to "Handle <tool>" (`:291-305`) |
| Journal and inbox lines with plain codes | yes | yes | partial | `JournalPanel` plus `explainCode` (`language.ts:3-38`); no wildlife code text in the table |
| Icon-plus-word state and units | partial | partial | partial | Threshold meter has `aria-valuetext` (`pest-desk.tsx:789-809`); no age chip, noise range or confidence word |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- There is no Wildlife tab and no field wildlife card. `wildlifeObservation` (pressure, age, confidence, stale, bird damage) is projected into `context.fields` but no component renders it.
- Scouting is a generic action: the fee, the dated observation and the species hint appear only in the engine preview/result, never before the walk.
- The control catalogue at `desks.ecology.wildlife` is unread, so a player cannot compare targets, crop coverage, cost, efficacy or duration.
- The install dialog is the one-size `ActionDialog`; there is no "this netting covers corn against deer" match line, no expected reduction and no expiry before confirm.
- No control timeline: expiry is a bare number of days on a row, not a dated strip with the pressure line underneath.
- No complaint card: `wildlifeCropDamageComplaint` (`wildlife.ts:633-648`) becomes a high-severity alert (`:864-884`), and the Neighbours desk only shows aggregate counts.
- No standing panel that ties a complaint to a standing delta or shows what improves it.
- No protected-versus-unprotected comparison, so the defence cannot be measured.
- No suggestion card for a stale observation or a control expiring this week; the pest alert path only offers the generic scout action.
- Glossary has no entries for exclusion, repellent, habituation or standing, so the first-use explanation the prompt asks for is missing.
- Rows are matched by regex against the bounded generic record walk (`pest-plan.ts:521-522`; `sessions/records.ts:178-231`, 14-field cap at `:125`), so a renamed field silently drops a row.

## Proposed UX

- **Pest desk > Wildlife tab** beside the existing pest and beneficial cards, with a season strip: controls installed (3 of 4), fields scouted this week, active complaints and standing band.
- **Field wildlife card** (one per field, always visible in the tab): a pressure band with the noisy point value, the age chip ("observed 4 days ago"), a confidence word, the species hint, each active control with a days-left pill and a habituation icon, and one primary verb chosen by state - Scout, Install, Re-scout or Repair.
- **Scouting sheet**: a three-step sheet - field, zone rows with sign counts and a species guess, then the fee and a "walk the edge" confirm. It says plainly that scouting records sign and does not create the pest.
- **Control catalog**: one card per control with target species, crops covered, cost per acre x acres = total, efficacy, duration and a "best for" line drawn from the catalogue's `targetIds`.
- **Install dialog**: field and control selectors, the match check, expected damage reduction, expiry date, the field's current observed pressure and the standing risk of doing nothing. The confirm button restates the cash posting.
- **Control timeline**: one strip per control from install date to expiry, with the observed pressure line beneath, so gaps and overlaps are visible; a text summary and a table view sit beside it.
- **Complaint card** (Inbox and Neighbours): the neighbour, the field, the claimed damage, the standing effect and three actions - inspect, install, respond.
- **Standing panel**: current standing band, recent complaint events and a short "what moves this" legend.
- **Season comparison**: protected and unprotected fields on the same axes - yield share, damage share, cash spent and standing.
- **Primary flow:** map -> office -> Pests -> Wildlife -> pick field -> read pressure and age -> Scout (fee shown) -> observation lands -> open catalog -> pick a matched control -> preview -> install -> the control appears on the field and the timeline -> expiry appears as a chore -> complaint arrives -> respond.
- Empty state: "No wildlife observations yet. Scout a field - the pressure is noisy until you walk it." with the Scout verb inline.

## Data and server needs

- Type `DeskViews.ecology.wildlife` (`protocol.ts:945-947`) from the existing catalogue projection (`observe.ts:593-604`) so the client can render targets, coverage, cost, efficacy, duration and habituation without guessing.
- A bounded `wildlife` desk projection per field: observed pressure, age, confidence, stale flag, bird damage share, installed controls with efficacy and expiry, blowout-equivalent states (habituated) and the next enabling tool from `get_wildlife_status` (`tools/registry/wildlife.ts:164-260`).
- Complaint rows from the community/neighbour observation with neighbour id, field, claimed damage cents, day and standing delta; the engine already keeps the complaint chain (`observe.ts:2688-2715`).
- Season comparison aggregates (protected vs unprotected yield, damage, cash, standing) from engine scoring - not inferable in the UI.
- Keep hidden pressure and future damage estimates out of every projection; show an honest unavailable state instead.
- Extend `PreviewResult.details` for scouting and install with cost, target match, coverage, expected reduction, duration and expiry.

## Accessibility

- Keyboard path: office dialog -> Pests tab -> Wildlife -> field list -> card -> catalog -> install dialog -> review -> confirm; the office dialog already traps focus (`office-dialog.tsx:305`), and the action dialog does too (`action-dialog.tsx:64`).
- Pressure, habituation and standing each carry an icon and a word, never colour alone; the pressure band uses the existing progressbar pattern with `aria-valuetext` (`pest-desk.tsx:789-809`).
- Units always: days, %, $ and head counts, with tabular figures for money.
- The timeline has a text summary and a table view; the catalog is a real list of sections with headings.
- Reduced motion removes the field badge pop and the pressure line draw; the settled state and all numbers remain. Sound is opt-in.
- 8th-grade copy with first-use explanations for exclusion, repellent, habituation and standing.

## Player mental model and learnability

- **Prerequisites:** animals eat crops, a fence can protect a field, and neighbours notice damage.
- **Likely misconception:** that one control solves all wildlife, and that scouting creates the pest. The catalog must show species and crop coverage, and the scouting sheet must say it only records sign.
- **First success:** installing a matched control and seeing the next scouting record show less damage.
- **Teaching order:** scout -> read the species hint -> match a control -> watch expiry -> handle a complaint -> compare fields.
- **Safe practice:** practice mode with one field; a control is a purchase but not irreversible; a complaint can be inspected before responding.

## Usability risks

- **A stale observation is read as current pressure** - prevention: the age chip and a warning tone at the pressure band; recovery: re-scout from the card.
- **The wrong control is bought for the species or crop** - prevention: the dialog names both matches and the catalog filters to compatible controls; recovery: the card shows the mismatch before expiry.
- **Hidden pressure is mistaken for no damage** - prevention: the card says observed pressure can lag the field and shows bird damage share; recovery: a fresh scout or an alert.
- **Trust risk: the noisy pressure is trusted as exact** - prevention: show the noisy value with a confidence word and never a fake range; recovery: repeat scouting narrows it, and the journal keeps each reading.

## Emotional experience and pacing

- **Before:** curiosity and a protective instinct - something is out there.
- **During:** detective work - reading sign, matching a defence, checking the price.
- **After:** relief when the rows stay standing; resolve when a complaint arrives.
- **Peak and ending:** the peak is a protected harvest with a quiet field; the ending is the season comparison and a standing report. Remove helplessness: there is always a next control to try.

## Juice and feedback moments

- **Sign found** (level 1): the scouting row lands with a species hint and a small footprint icon; reduced motion: static row; sound: a soft rustle, opt-in.
- **Control installed** (level 2): the field edge draws the netting line and the expiry chip appears; reduced motion: static edge; sound: one firm stake tap, opt-in.
- **Complaint arrives** (level 2): a calm amber card with the neighbour and field, no alarm; reduced motion: static card; sound: one low note, opt-in.
- **Protected harvest** (level 3): the yield settles above the unprotected baseline with the final numbers kept; reduced motion: final numbers; sound: a quiet harvest, opt-in.

## Open questions

- How much of the hidden pressure should the player ever see, and does showing any of it break the tracking fantasy?
- Should neighbours be named characters with memory, or an aggregate standing number?
- Is a control's expiry better taught as a hard date, a fading efficacy bar, or a chore on the plan queue?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Observed pressure shows its age, its noisy basis and a confidence word, never as exact truth.
- [ ] A control shows target species, crop coverage, cost, efficacy and expiry before purchase.
- [ ] An expired or habituated control is visibly expired and stops claiming protection.
- [ ] A complaint shows its field, its claimed damage and the standing effect.
- [ ] Scouting or installing does not invent damage that was not already there.
- [ ] The season comparison shows protected and unprotected fields on the same axes.
- [ ] Any value the engine does not publish - hidden pressure, a future damage estimate - shows an honest unavailable state.

## Core dependencies (out of scope)

- Wildlife pressure, species profiles, control efficacy, seasonal windows and the isolated wildlife random stream are engine models; the UI displays their outputs.
- Crop damage, yield and grade effects are engine authority.
- Complaint recording, neighbour standing and Night settlement are engine rules.
- A noise range around the scouted pressure is an engine statistic; until it exists the UI shows the point estimate with its confidence word.
- If the engine does not publish hidden pressure or a damage forecast, the UI shows an honest unavailable state rather than a UI guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Wildlife tab and no field wildlife card. `wildlifeObservation` (pressure, age, confidence, stale, bird damage) is projected into `context.fields` but no component renders it.
  - Scouting is a generic action: the fee, the dated observation and the species hint appear only in the engine preview/result, never before the walk.
  - The control catalogue at `desks.ecology.wildlife` is unread, so a player cannot compare targets, crop coverage, cost, efficacy or duration.
  - The install dialog is the one-size `ActionDialog`; there is no "this netting covers corn against deer" match line, no expected reduction and no expiry before confirm.
  - No control timeline: expiry is a bare number of days on a row, not a dated strip with the pressure line underneath.
  - No complaint card: `wildlifeCropDamageComplaint` (`wildlife.ts:633-648`) becomes a high-severity alert (`:864-884`), and the Neighbours desk only shows aggregate counts.
  - No standing panel that ties a complaint to a standing delta or shows what improves it.
  - No protected-versus-unprotected comparison, so the defence cannot be measured.
  - No suggestion card for a stale observation or a control expiring this week; the pest alert path only offers the generic scout action.
  - Glossary has no entries for exclusion, repellent, habituation or standing, so the first-use explanation the prompt asks for is missing.
  - Rows are matched by regex against the bounded generic record walk (`pest-plan.ts:521-522`; `sessions/records.ts:178-231`, 14-field cap at `:125`), so a renamed field silently drops a row.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
