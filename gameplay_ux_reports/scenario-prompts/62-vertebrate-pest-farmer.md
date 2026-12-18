# Vertebrate pest - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/62-vertebrate-pest-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk already publishes a wildlife control catalog with cost, efficacy, persistence and an Install action whose disabled reason ("scout again: the last observation is stale" / "control cap reached") is visible on hover, plus installed controls with habituation, a wildlife scouting list with pressure/staleness/confidence/bird damage, and a break-even line explaining when a control pays (`src/_astro/src/components/game/pest-desk.tsx:795-1084`). The Field desk repeats the scout chip per field (`field-desk.tsx:1369-1372`, `1531-1558`), and the glossary explains wildlife pressure, economic threshold and habituation (`glossary.ts:301-322`). Missing are the detective-and-receipt layer: no scouting sheet with zone rows/species guess/fee, no install dialog with target/crop match and a persistent receipt, no control timeline with expiry, no complaint card with standing effect, and no protected-vs-unprotected season comparison. The strongest new finding is an honesty precedent: installed controls explicitly say "efficacy, days left and habituation stay 'not reported' until the projection carries them" (`pest-desk.tsx:1009-1013`) - exactly the unavailable-state discipline the prompt demands.

## What the prompt asks for

- A Pest desk with a Wildlife tab, a field wildlife card, a scouting sheet, a control catalog, an install dialog, a control timeline, a complaint card, a standing panel and a season comparison.
- Read observed pressure with a noise range, species hint, observation staleness, active controls and remaining life.
- Scout with a dated, noisy observation and a species hint; know that scouting only records sign and does not create damage.
- Know controls' species targets, crop coverage, cost, efficacy and duration; install deliberately with cash posting and an expiry date.
- Watch decay and re-scout/re-install before damage returns; a stale observation warns and re-enables install.
- Handle neighbour complaints and standing, with a card naming field, claimed damage and response options.
- Measure protected vs unprotected fields through yield, sale gates, cash and NAV.
- Install dialog with field/control pickers, incompatible controls listed with a reason, expected reduction labelled an estimate, and a receipt that persists ("queued for day X" when work-ordered).
- Keyboard path, icon+word pressure/control/standing, tabular units, text view for the timeline, reduced motion, opt-in sound, first-use terms, 360 px stacked catalog/dialog and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field wildlife card with pressure + staleness | yes | partial | no | Scouting list shows field, pressure ("not published" if null), fresh/aging/stale chip with days, confidence and bird damage (`pest-desk.tsx:1033-1076`). |
| Noise range / confidence word | partial | no | no | Confidence percent is shown (`pest-desk.tsx:1064-1067`); no ± band or confidence word. |
| Scouting sheet with fee/date/species guess | no | partial | no | Scouting results listed but no walk-the-edge recording sheet; `scout-wildlife` is a chore (`tutorial.ts:148-152`). |
| Control catalog species/crop/cost/efficacy/duration | partial | partial | no | Control table shows name, $/ac, efficacy %, days and Install (`pest-desk.tsx:895-975`); crop coverage not shown in the row. |
| Break-even / "best for" guidance | yes | yes | no | Break-even line names the cheapest control against crop value (`pest-desk.tsx:882-893`); glossary defines the threshold (`glossary.ts:301-308`). |
| Install with picker + reason on disabled control | partial | partial | no | Install button disabled with `title` reason for stale/cap (`pest-desk.tsx:947-968`); no field/control picker dialog. |
| Installed controls with remaining life / habituation | partial | no | no | Installed rows show id/control and habituation fresh/ignored (`pest-desk.tsx:981-1007`); days left "not reported". |
| Control timeline with expiry | no | no | no | No strip; only install day is persisted (`pest-desk.tsx:1009-1013`). |
| Neighbour complaint card + standing panel | partial | no | no | Generic counterparty panel has neighbour/complaint labels and a neighbour count (`counterparty-panel.tsx:42-65`, `134`, `383-411`); no complaint card with standing effect. |
| Season comparison protected vs unprotected | no | no | no | No comparison surface for wildlife. |
| Persistent install receipt / queued label | no | no | no | Generic receipt stage keeps call lines (`action-dialog.tsx:1043-1083`), no control/expiry receipt. |
| Glossary / tutorial | yes | partial | no | wildlife-pressure, economic-threshold, habituation entries (`glossary.ts:301-322`); `scout-wildlife` tutorial step (`tutorial.ts:148-152`). |

## Gaps

- **No scouting sheet.** The list shows results (`pest-desk.tsx:1033-1076`) but there is no zone-row entry with sign counts, species guess, notes and a fee shown before the walk - so "scouting only records sign" cannot be taught at the point of action.
- **No install dialog.** Install is a direct prefilled button (`pest-desk.tsx:920-968`); there is no read-back of species/crop match, expected reduction (labelled estimate), duration and expiry, and no picker with an incompatible-control reason.
- **Disabled reason is a tooltip, not on the button face.** `title` carries the stale/cap reason (`pest-desk.tsx:955-962`), which touch and keyboard users may miss - a specific disabled-option risk.
- **No control timeline or expiry.** Installed controls persist only id and day (`pest-desk.tsx:1009-1013`), so decay, gaps and re-install timing are invisible.
- **No complaint/standing story.** The counterparty panel is generic (`counterparty-panel.tsx:42-65`); no field, claimed damage, standing effect or response options are joined into a card.
- **No protected-vs-unprotected comparison**, and no pressure reading beyond a confidence percent (`pest-desk.tsx:1064-1067`) - the prompt's "noise range and confidence word" is only half covered.
- **No receipt persistence**, and no queued-install label.

## Proposed UX

- **One Pest desk with a Wildlife tab** containing a field wildlife card, a scouting sheet, a control catalog, an install dialog, a control timeline, a complaint card, a standing panel and a season comparison. Reuse Card/Tabs/Badge/table and the existing `install_wildlife_control` action; no new navigation.
- **Field wildlife card (always visible):** pressure band with a noise range (e.g. "high ±1"), an "observed N days ago" chip, species hint with a confidence word, active controls with days remaining, and one enabling verb. Use the existing chips from `pest-plan.ts:1167-1249` and the per-field badge from `field-desk.tsx:1531-1558`.
- **Scouting sheet:** zone rows with sign counts, a species guess, notes and a "Record" action; the fee is shown before the walk. Copy states that scouting records sign only and does not create damage (the prompt's misconception correction).
- **Control catalog:** cards showing target species, crops covered, cost, efficacy, duration and a "best for" note, reusing the table at `pest-desk.tsx:895-975`. Incompatible controls stay listed with "does not cover this crop" rather than disappearing; the break-even line stays (`pest-desk.tsx:882-893`).
- **Install dialog (reuse `action-dialog.tsx`):** field and control pickers; a read-back of species and crop match, cost, expected reduction labelled an estimate, duration and expiry date; above Confirm in "The deal" (`action-dialog.tsx:753-784`). Write stale/cap/cash/species reasons **on the button face and as adjacent text**, not only in `title` (`action-dialog.tsx:846-858` is the model). After Confirm keep the receipt - control, field, cost, target species, expiry - until dismissed, with "scout this field" as the next step and "queued for day X" for a work-ordered install.
- **Control timeline:** a strip per control from install to expiry with the pressure line beneath; a text summary and table view. Where the engine has not published efficacy or days left, keep "not reported" (`pest-desk.tsx:1009-1013`) and never show 100% protection.
- **Complaint card and standing panel:** from the generic counterparty view (`counterparty-panel.tsx`), add the neighbour, field, claimed damage, standing effect and three actions - inspect, install, respond. Never invent damage; complaints are records, not new pressure.
- **Season comparison:** protected vs unprotected fields on the same yield/cash/standing axes, reusing the season recap component.
- **Primary flow:** scout → identify species hint → match control → install → watch expiry → handle complaint → compare fields. Stage re-scout reminders as chores in the plan tray (`plan-tray.tsx`); no auto-reinstall.

## Data and server needs

- A pressure noise range and confidence word per field; current chips publish a `pressure` number, `confidencePct` and `ageDays` (`pest-plan.ts:1167-1249`) but no band.
- Crop coverage and a species/crop match reason on control profiles, which the catalog table does not currently show (`pest-desk.tsx:919-940`).
- An installed-control projection with efficacy, days left and habituation; the client currently says these are "not reported" (`pest-desk.tsx:1009-1013`).
- Complaint records with field, claimed damage, standing effect and response options; the generic counterparty projection has only neighbour counts (`counterparty-panel.tsx:383-411`).
- A protected-vs-unprotected season dataset with yield, cash and standing.
- Privacy: farm-state projections only; neighbour identity stays as the engine publishes it (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Pest desk → Wildlife tab → field card → catalog → install dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- Pressure, control state and standing carry an icon and a word, never colour alone; fresh/stale badges already pair word with variant (`pest-desk.tsx:1046-1063`).
- Units always: days, %, $ and head counts with tabular figures (`pest-desk.tsx:932-940`).
- The control timeline needs a text summary and table view; `work-window-strip.tsx:45-48` gives an accessible-label precedent.
- Reduced motion removes the badge pop; settled state remains; sound opt-in.
- Explain exclusion, repellent and standing on first use; wildlife pressure, economic threshold and habituation already have entries (`glossary.ts:301-322`).
- At 360 px the catalog and install dialog stack one card per control with no horizontal scroll and 44 px install/cancel targets; axe serious/critical clean; the pressure band's accessible name reads "pressure high, observed 4 days ago, ±1 band".

## Player mental model and learnability

- **Prerequisites:** animals eat crops; a fence can protect a field; neighbours notice damage.
- **Likely misconception:** one control solves all wildlife, and scouting creates the pest. The catalog shows species/crop coverage and the scouting sheet says it only records sign.
- **First success:** install a matched control and see the next scouting record show less damage; the tutorial already teaches the scout step (`tutorial.ts:148-152`).
- **Teaching order:** scout → species hint → match control → watch expiry → handle a complaint → compare fields.
- **Safe practice:** practice mode with one field; a control is a purchase but not irreversible; a complaint can be inspected before responding.

## Usability risks

- **A stale observation is read as current pressure** - prevention: age chip and warning at the pressure band (`pest-desk.tsx:1046-1083`); recovery: scout again - install is already disabled when all fields are stale.
- **The wrong control is bought for the species or crop** - prevention: dialog names both matches and catalog filters; recovery: card shows mismatch before expiry.
- **Hidden pressure mistaken for no damage** - prevention: card says observed pressure can lag the field; recovery: fresh scout or alert.
- **The pressure number trusted as exact** - prevention: show a noise range and confidence word; recovery: repeat scouting narrows it.
- **A disabled Install with no visible reason** - prevention: write the stale/cap/cash reason on the button face and adjacent text instead of only `title` (`pest-desk.tsx:955-962`); recovery: catalog filters to compatible controls.
- **Trust risk - missing efficacy read as full protection** - prevention: "efficacy not published" and claim no reduction (`pest-desk.tsx:1009-1013`); recovery: season comparison shows protected vs unprotected outcomes.

## Emotional experience and pacing

- **Before:** curiosity and protective instinct - something is out there.
- **During:** detective work - reading sign, choosing the defence.
- **After:** relief when rows stand; resolve when a complaint arrives.
- **Peak and ending:** protected harvest with a quiet field; ending is the season comparison and standing report. Remove helplessness: always offer a next control to try.

## Juice and feedback moments

- **Sign found** (level 1): scouting row lands with species hint and footprint icon; reduced motion: static row; sound: soft rustle, opt-in.
- **Control installed** (level 2): field edge draws the netting line and expiry chip appears; reduced motion: static edge; sound: firm stake tap, opt-in.
- **Complaint arrives** (level 2): calm amber card with neighbour and field; reduced motion: static card; sound: one low note, opt-in.
- **Protected harvest** (level 3): yield settles above the unprotected baseline; reduced motion: final numbers; sound: quiet harvest, opt-in.
- Decision surfaces stay at level 1; no klaxon for a complaint.

## Open questions

- How much of the hidden pressure should the player ever see, given only a confidence percent is published today (`pest-desk.tsx:1064-1067`)?
- Should neighbours be named characters or an aggregate standing number, given the generic counterparty panel (`counterparty-panel.tsx:383-411`)?
- Is expiry shown as a hard date or a fading efficacy bar, when the client presently has no days-left projection (`pest-desk.tsx:1009-1013`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Observed pressure shows its age, noise range and confidence word.
- [ ] A control shows target species, crop coverage, cost, efficacy and expiry before purchase.
- [ ] An expired control is visibly expired and stops claiming protection.
- [ ] A complaint shows its field, claimed damage and standing effect.
- [ ] Scouting/installing does not invent damage that was not already there.
- [ ] The season comparison shows protected and unprotected fields on the same axes.
- [ ] Any unpublished value shows an honest unavailable state.
- [ ] The install dialog uses pickers and lists an incompatible control with its reason.
- [ ] The install receipt stays in the dialog until dismissed, and a queued install is labelled queued.
- [ ] Expected reduction is labelled an estimate; missing efficacy says "not published", never 100%.
- [ ] At 360 px catalog and dialog have no horizontal overflow, and axe is serious/critical clean.

## Core dependencies (out of scope)

- Wildlife pressure, species profiles, control efficacy, seasonal windows and the isolated wildlife random stream are engine models; the UI displays their outputs (`pest-plan.ts:1004-1249`).
- Crop damage, yield and grade effects are engine authority.
- Complaint recording, neighbour standing and Night settlement are engine rules; the UI shows the record and its effect.
- If the engine does not publish hidden pressure, a damage forecast, control efficacy or days left, the UI shows an honest unavailable state rather than a UI guess (`pest-desk.tsx:1009-1013`).
- A pressure noise band and crop coverage on controls are projections not currently published; until then the catalog says "not published".
