# Vertebrate pest and wildlife control - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/62-vertebrate-pest-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk shows species cards, a control catalogue, break-even pressure and per-field scouting chips with age, confidence and stale gating, but there is no field wildlife card with a species hint, no noise range, no control timeline, no complaint card tied to standing, and no protected-versus-unprotected season view.

## What the prompt asks for

- **Read the sign:** observed pressure with a noise range, species hint, observation age and staleness, active controls with remaining life, and where damage is heading.
- **Know the controls:** per control, target species, crop coverage, cost, efficacy and duration for exclusion, netting, repellent and rodent profiles.
- **Install deliberately:** preview cash, target match, crop coverage, expected reduction, expiry and standing consequence, then confirm.
- **Watch decay:** habituation and expiry visible, re-scout and re-install before damage returns.
- **Keep the peace:** high-pressure alerts, crop-damage complaints, neighbour standing and what moves it.
- **Measure the defence:** protected versus unprotected fields in yield, sale gates, cash and NAV.
- Screens: field wildlife card, scouting sheet, control catalog, install dialog, control timeline, complaint card, standing panel, season comparison, suggestions and journal/inbox lines.
- Never hide that observed pressure is noisy and may lag hidden pressure, that a control suppresses loss rather than creating safety, or the standing effect of a complaint.
- Accessibility: keyboard path, icon plus word for pressure/control/standing, units (days, %, $, head), timeline text summary and table view, reduced motion, 8th-grade copy with first-use jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-field observed pressure, age, confidence, stale badge | partial | partial | partial | `pest-desk.tsx:1013-1076`; `field-desk.tsx:1530-1558`; `pest-plan.ts:1164-1192`; `observe-alerts.ts:3940-3975`; `wildlife.ts:594-632` |
| Species hint and where damage is heading | no | no | no | The observation is collapsed to its maximum (`wildlife.ts:617-629`); the chip shows one number (`pest-plan.ts:1183`); species cards name species only in the catalogue (`pest-desk.tsx:841-875`) |
| Noise range around pressure | no | no | no | Noise is internal to the draw (`wildlife.ts:253-267`); the UI shows a point value plus confidence percent (`pest-desk.tsx:1031-1059`) |
| Active controls with efficacy, days left, habituation, damage | partial | partial | partial | Rows `pest-desk.tsx:808-839`; parser `pest-plan.ts:710-766`; the desk itself says only id and install day persist (`pest-desk.tsx:1000-1004`) |
| Control catalog with targets, crops, cost, efficacy, duration | partial | partial | no | Species-card tables `pest-desk.tsx:891-966`; catalogue parser `pest-plan.ts:1005-1078`; no per-control crop coverage or "best for" line |
| Break-even / economic threshold | yes | partial | partial | `pest-desk.tsx:868-890`; `pest-plan.ts:1097-1102`; the threshold is returned by `get_wildlife_status` (`registry/wildlife.ts:226-251`) |
| Install dialog with match check, expected reduction, expiry | partial | partial | no | Install prefills control and first scouted field (`pest-desk.tsx:186-199`); the rest is the generic `ActionDialog` (`action-dialog.tsx:694-730`, `:883-981`) |
| Stale observation blocks install | yes | no | partial | Disabled with a title reason (`pest-desk.tsx:941-953`, `:1069-1074`); the engine itself only refuses below payback or cap (`wildlife.ts:663-702`) |
| Control timeline with expiry and pressure line | no | no | no | Only `daysLeft` text on a row (`pest-desk.tsx:821-823`); no calendar chore, strip or table |
| Neighbour complaint card with field, damage, responses | partial | partial | partial | Aggregate counts only (`neighbours-desk.tsx:124-150`, `:240-270`); the engine builds a complaint descriptor and a high alert (`wildlife.ts:633-645`, `:837-884`); `respond_to_complaint` exists as a tool |
| Standing panel with complaint events | partial | no | no | Standing strip and standings table (`neighbours-desk.tsx:356-396`, `:398-450`); nothing ties a wildlife complaint to a standing delta |
| Season comparison, protected versus unprotected | no | no | no | No wildlife section in `season-recap.tsx:105-195` |
| Suggestions for staleness, expiry, habituation | partial | n/a | n/a | Only the stale-scout card (`suggestions.ts:265-276`) |
| First-use explanations | partial | partial | n/a | Economic threshold, habituation and wildlife pressure in `glossary.ts:298-320`; no exclusion, repellent or standing |
| Tutorial hook | yes | n/a | n/a | Scout objective and progress (`tutorial.ts:146-150`, `:83`) |
| Install receipt with a next step and queued state | partial | partial | partial | Generic receipt stage with money lines (`action-dialog.tsx:883-981`); no "scout this field", no queued label |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- No field wildlife card: the scouting chip is a one-line row inside a desk-wide list (`pest-desk.tsx:1025-1066`), not a per-field card with a species hint, control state and one next verb.
- No species hint per field: the engine keeps per-species values in the observation record (`wildlife.ts:217-225`) but the status readout collapses them to the maximum (`wildlife.ts:617-629`), so the projection cannot say which animal is present.
- No noise range: the scouted estimate is deliberately noisy (`wildlife.ts:234-273`) yet the UI shows a single number and a confidence percent, which reads more exact than the model is.
- Installed-control rows often have no efficacy, days left or habituation (`pest-desk.tsx:1000-1004`); the watch-decay loop cannot be completed from the UI.
- Remove is a disabled button titled "removal is not available yet" (`pest-desk.tsx:988-995`), so a habituated control cannot be cleared to make room under the cap.
- The install dialog has no wildlife-specific match line, expected reduction, expiry or standing-risk preview; it is the generic form with two prefilled arguments (`pest-desk.tsx:189-199`).
- No control timeline or calendar chore: expiry is at best a number on a row (`pest-desk.tsx:821-823`).
- No complaint card: the Neighbours desk shows counts and hints (`neighbours-desk.tsx:130-135`) while the complaint descriptor and alert exist in the engine (`wildlife.ts:633-645`, `:837-884`).
- The standing strip is generic (`neighbours-desk.tsx:356-396`); nothing links a wildlife complaint to a standing delta or explains what improves it.
- No protected-versus-unprotected comparison in `season-recap.tsx`.
- Only one wildlife suggestion exists (stale scouting); nothing suggests an expiring or habituated control (`suggestions.ts:265-276`).
- The catalogue is not filtered to the selected field's crop, and the control table has no crop-coverage column (`pest-desk.tsx:891-966`).
- Rows are matched by regex over a bounded generic record walk (`pest-plan.ts:706-716`), so a renamed field silently drops a control.

## Proposed UX

- **Pest desk > Wildlife tab:** keep the species cards and the scouting list, then add a season strip (controls installed 3 of 4, fields scouted this week, active complaints, standing band) and a per-field card list ordered by urgency.
- **Field wildlife card:** a pressure band with the point value and an explicit "noisy estimate" label, an age chip ("observed 4 days ago"), a confidence word, the species hint when published (otherwise "species not reported"), one row per control with a days-left pill and a habituation icon, and one primary verb chosen by state - Scout, Install, Re-scout or Replace.
- **Scouting sheet:** field, zone rows with sign counts, species guess, the fee shown before the walk, and a line stating that scouting records sign and does not create the pest.
- **Control catalog:** keep the species tables; add crop coverage per control and a one-line "best for" note; filter controls to the selected field's crop and keep incompatible controls listed with their reason.
- **Install dialog:** field and control pickers, a match line ("this netting covers corn against crows and geese"), expected reduction labelled an estimate, the expiry date, the current observed pressure, cash after and the standing risk of doing nothing; Confirm restates the cash posting.
- **Control timeline:** one strip per installed control from install day to expiry with the observed-pressure line underneath, so gaps and overlaps are visible; ship a text summary and a table view.
- **Complaint card** (Inbox and Neighbours): neighbour, field, claimed damage, standing effect and three actions - inspect, install, respond.
- **Standing panel:** current band, recent complaint events and a short "what moves this" legend.
- **Season comparison:** protected and unprotected fields on the same axes - yield share, damage share, control cash and standing.
- **Primary flow:** map -> office -> Pests -> Wildlife -> pick field -> read pressure and age -> Scout (fee shown) -> observation lands -> open catalogue -> pick a matched control -> preview -> install -> control appears with expiry -> complaint arrives -> respond.
- **Empty state:** "No wildlife observations yet. Scout a field - the pressure is noisy until you walk it." with the Scout verb inline.

## Data and server needs

- Carry efficacy, days left, expiry day and habituation into the installed-control records; the engine already computes them (`wildlife.ts:274-301`) but the projection drops them.
- Publish a per-species observation breakdown, or an explicit "species not reported" contract, so the field card can show an honest hint.
- Publish the observation noise bound if the engine can expose it; otherwise keep the point estimate and confidence word and never invent a range.
- Type the wildlife catalogue in `protocol.ts` (`WildlifeCatalogueView`, `protocol.ts:2777-2799`) instead of re-parsing a loose record.
- Project complaint rows with neighbour id, field, claimed damage cents, day and standing delta from the community observation.
- Project season aggregates (protected versus unprotected yield, damage, control cash, standing) from engine scoring; they cannot be inferred in the UI.
- Extend `PreviewResult.details` for scouting and install with cost, target match, crop coverage, expected reduction, duration and expiry.
- Keep hidden pressure and future damage estimates out of every projection; show an honest unavailable state instead.

## Accessibility

- Keyboard path: office dialog -> Pests -> Wildlife tab -> field card -> species card -> Install -> dialog -> confirm; the office dialog traps focus (`office-dialog.tsx:563`) and the action dialog traps and restores it (`action-dialog.tsx:137`, `:225-228`).
- Pressure, staleness, habituation and standing each carry a word in a badge, never colour alone (`pest-desk.tsx:1037-1054`, `:824-826`).
- The species catalogue is a real table with a caption and row headers (`pest-desk.tsx:891-923`).
- Units always: days, %, $/acre and head counts, with tabular figures for money (`pest-desk.tsx:925-933`).
- The timeline must ship with a text summary and a table view; the catalogue already reads as headed sections.
- Reduced motion removes the field badge pop and the timeline draw; the settled numbers remain. Sound is opt-in.
- 8th-grade copy with first-use explanations for exclusion, repellent, habituation and standing; three of these are now in the glossary (`glossary.ts:298-320`).
- At 360 px the catalogue and install dialog stack one card per control with no horizontal scroll, and Install/Cancel are 44 px targets.
- Axe serious/critical clean on the Wildlife tab and the install dialog; the pressure band's accessible name reads "pressure high, observed 4 days ago, ±1 band" when a range exists, matching the visible chip.

## Player mental model and learnability

- **Prerequisites:** animals eat crops, a fence can protect a field, and neighbours notice damage.
- **Likely misconception:** that one control solves all wildlife, and that scouting creates the pest. The species card keeps target species and crops visible, and the scouting sheet says it only records sign.
- **First success:** installing a matched control and seeing the next scouting record show less damage.
- **Teaching order:** scout -> read the species hint -> match a control -> watch expiry -> handle a complaint -> compare fields.
- **Safe practice:** practice mode with one field; a control is a purchase but not irreversible; a complaint can be inspected before responding.

## Usability risks

- **A stale observation is read as current pressure** - prevention: the age badge, the destructive "stale" word and the disabled Install reason (`pest-desk.tsx:941-953`, `:1069-1074`); recovery: re-scout from the suggestion card.
- **The wrong control is bought for the species or crop** - prevention: the species card groups only controls that target it and lists its crops (`pest-desk.tsx:868-875`, `pest-plan.ts:1116-1118`); recovery: the installed-control row shows the mismatch before expiry.
- **Hidden pressure is mistaken for no damage** - prevention: the card says observed pressure can lag the field and shows bird damage share (`pest-desk.tsx:1060-1064`); recovery: a fresh scout or an alert.
- **Trust risk - the noisy pressure is trusted as exact** - prevention: show it with the confidence percent and a "noisy estimate" label, never a fabricated range (`pest-desk.tsx:1055-1059`); recovery: repeat scouting narrows it and the journal keeps each reading.
- **An installed control silently stops protecting** - prevention: show habituation and expiry even when "not reported", and make the cap state explicit (`pest-desk.tsx:854-860`, `:972-999`); recovery: re-scout and re-install, or remove when the action exists.
- **A disabled Install with no visible reason** - prevention: when cash, a species mismatch or the cap blocks the install, the reason is written on the button; recovery: the catalogue filters to compatible controls.

## Emotional experience and pacing

- **Before:** curiosity and a protective instinct - something is out there.
- **During:** detective work - reading sign, matching a defence, checking the price.
- **After:** relief when the rows stay standing; resolve when a complaint arrives.
- **Peak and ending:** the peak is a protected harvest with a quiet field; the ending is the season comparison and a standing report. Remove helplessness: there is always a next control to try.

## Juice and feedback moments

- **Sign found** (level 1): the scouting row lands with a small footprint icon and the confidence word; reduced motion: static row; sound: a soft rustle, opt-in.
- **Control installed** (level 2): the field edge draws the netting line and the expiry chip appears; reduced motion: static edge; sound: one firm stake tap, opt-in.
- **Complaint arrives** (level 2): a calm amber card with the neighbour and field, no alarm; reduced motion: static card; sound: one low note, opt-in.
- **Protected harvest** (level 3): the yield settles above the unprotected baseline with final numbers kept; reduced motion: final numbers; sound: a quiet harvest, opt-in.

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
- [ ] The install dialog uses pickers for field and control, and an incompatible control is listed with its reason.
- [ ] The install receipt - control, field, cost, expiry - stays in the dialog until dismissed, and a queued install is labelled queued.
- [ ] Expected reduction is labelled an estimate; a missing efficacy says "not published", never 100%.
- [ ] At 360 px the catalogue and dialog have no horizontal overflow, and axe reports no serious or critical violation.

## Core dependencies (out of scope)

- Wildlife pressure, species profiles, control efficacy, seasonal windows and the isolated wildlife random stream are engine models (`wildlife.ts:34-148`); the UI displays their outputs.
- Crop damage, yield and grade effects are engine authority (`wildlife.ts:505-545`).
- Complaint recording, neighbour standing and Night settlement are engine rules (`wildlife.ts:633-645`, `:837-884`).
- A noise range around the scouted pressure is an engine statistic; until it exists the UI shows the point estimate with its confidence word.
- If the engine does not publish hidden pressure or a damage forecast, the UI shows an honest unavailable state rather than a UI guess.
