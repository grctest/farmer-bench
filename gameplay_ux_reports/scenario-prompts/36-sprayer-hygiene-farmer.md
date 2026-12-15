# Sprayer hygiene - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/36-sprayer-hygiene-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Sprayer care card already reads tank residue, stored product with efficacy, pollinator notices, rinsate records with detection risk, contamination and boom spills, but there is no changeover wizard, no pass/advisory/block label sheet, no apiary-distance panel, and the illegal disposal path is offered as an equal choice.

## What the prompt asks for

- **Run a clean fleet:** register each sprayer, track what is loaded, know the residue left in the tank.
- **Clean changeovers:** switch loads only after a complete cleanout, with the cost seen before it posts.
- **Dispose of rinsate legally:** pay for proper disposal; never let an illegal dump happen quietly.
- **Protect pollinators:** notify apiaries before bloom sprays and keep notices valid for their window.
- **Stay inside the label:** rate, crop, stage, buffer, wind, re-entry and pre-harvest interval checked before the pass.
- **Keep neighbours:** drift, complaints and standing make a clean application feel like a good deed.
- A changeover wizard, rinsate drawer, pollinator panel, label-check sheet, application ticket, in-dialog receipt and deal preview.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sprayer header with residue, stored product, notices, next legal action | partial | partial | no | Machines & residue `sprayer-hygiene-card.tsx:102`; notices `:270`; no REI/PHI or next legal action on the card |
| Register a sprayer | yes | yes | no | Register button `sprayer-hygiene-card.tsx:47` |
| Stored product with shelf life and efficacy | yes | yes | no | `sprayer-hygiene-card.tsx:228`; expiry badge `:244`; efficacy `:252` |
| Changeover / cleanout | partial | yes | no | Clean button with cost `sprayer-hygiene-card.tsx:141`; no wizard |
| Rinsate disposal, legal vs illegal | partial | yes | no | Drawer `sprayer-hygiene-card.tsx:321`; detection risk `:335`; illegal button `:384` |
| Pollinator notice with validity | partial | yes | no | Notices `sprayer-hygiene-card.tsx:270`; expired badge `:289`; bloom alerts `:300` |
| Apiary panel: bloom fields, apiaries near each field, distance | no | no | no | Bloom rows exist in `apiary-plan.ts:484`; the sprayer card does not use them |
| Label-check sheet: pass / advisory / block per row | partial | partial | no | Read-only pre-flight `sprayer-hygiene-card.tsx:161`; reasons only `:220`; first field only `protocol.ts:3992` |
| Wind, REI, PHI before the pass | partial | partial | no | Field spray stop at `field-desk.tsx:1303`; not joined to the spray dialog |
| Spray a field with bounded rate | partial | yes | no | Spray action `action-catalog.ts:230`; rate hint `action-fields.ts:544` |
| Application ticket with settled/estimate lines | partial | partial | no | Generic receipt `action-dialog.tsx:883`; no spray ticket |
| Neighbour standing and drift events | partial | partial | no | Neighbours desk; the sprayer card shows no drift or complaint link |
| Empty state | yes | no | no | `sprayer-hygiene-card.tsx:38` |

Legend: **Guided Farm** = the `/game` Office desks and action dialogs; **Manual** = the `/play` tool browser; **AI cockpit** = the `/ai` run view and its linked transcripts. yes = present and specific; partial = a related surface exists but a prompt requirement is missing; no = absent in the current source.

## Gaps

- **No changeover wizard.** The machine row offers one `Clean · $X` button (`sprayer-hygiene-card.tsx:141`); there is no previous-load → cleanout → next-load sequence, and no per-step cost line before the clean button enables.
- **The label sheet is not a sheet.** The pre-flight (`sprayer-hygiene-card.tsx:161`) is a key/value list for one field only (`protocol.ts:3992`) with no pass/advisory/block rows, no crop row, no wind row, and no rate check against the label range.
- **Timing checks are separated.** Wind, window and drift live on the field desk (`field-desk.tsx:1303`); REI and PHI live in the sprayer projection; the spray dialog joins neither before confirm.
- **The apiary panel is missing.** Notices list `fieldId` and `apiaryId` (`sprayer-hygiene-card.tsx:284`) but never the apiary's distance, and bloom fields are only in the Apiary desk (`apiary-plan.ts:484`).
- **Expired notices are not one tap from renotify.** The expired badge (`:289`) sits beside a generic `Notify an apiary` button (`:309`) that reopens the whole form.
- **The illegal dump is an equal-weight choice.** `Record an illegal dump` is a destructive button beside the legal one (`:384`), with no second acknowledgement or consequence summary at the point of choice.
- **No next legal action.** The card lists state but does not say what is legal now.
- **Contamination is a dead end.** Contamination rows (`:403`) do not link to the application that caused them.
- **Efficacy is not carried into the spray form.** Stored-product efficacy (`:252`) is not warned about when the product is selected for a pass.
- **No application ticket.** The generic receipt repeats the choice and a few money lines, not field, product, rate, acres, cost, efficacy, residue after and standing note labelled settled or estimate.
- **No standing trend.** Drift events and complaints are not shown with the sprayer.

## Proposed UX

Keep the Sprayer care card as the hub, but make it a machine header plus one next action:

1. **Sprayer header:** machine name, residue chips by mode of action, stored product count, notice badges, field REI/PHI, and `Next legal action: Clean before load` (or `Spray Field 4`, `Renotify apiary`).
2. **Three primary verbs:** `Clean`, `Dispose rinsate`, `Notify apiary`, each 44 px and each opening its own panel.
3. **Changeover wizard:** three steps - previous load (read-only), cleanout (cost, crew hours, water, and what clears), next load (product picker). One screen per step; the clean button enables only after the cost line appears.
4. **Label-check sheet inside the spray dialog:** one row per check - crop, stage, rate against the label range, buffer, wind, REI, PHI, plant-back, resistance - each `Pass`, `Advisory` or `Block` with the reason in words and an icon. A blocked row names itself under the disabled spray button. Priced advisory cuts are a number the player accepts or declines.
5. **Pollinator panel:** fields in bloom with their apiaries and distance, notice validity with days remaining, expired notices greyed with a one-tap `Notify again`.
6. **Rinsate drawer:** legal paid path as the default; the illegal option is visually distinct, states fine and detection risk, and needs a second confirm. A record that cannot be paid shows `pending`, never `disposed`.
7. **Application ticket:** receipt stage with field, product, rate, acres, cost, efficacy note, residue after and standing note, each labelled settled or estimate, and `Spray another field`.

This is already a dense card; do not add a fifth open panel - move stored product and boom spills behind `<details>` once the wizard exists.

## Data and server needs

- Extend `SprayerHygieneView` (`protocol.ts:3985`) with a label check per field rather than only the first (`:3992`), and with wind, REI and PHI so one sheet can show every row.
- Join the field `sprayStop` (`field-desk.tsx:1057`) into the spray dialog prefill.
- Expose apiary distance per field from the drift geometry already read in `apiary-plan.ts:195`.
- Add the contamination source application id to the contamination rows.
- Carry stored-product efficacy into the product picker's option label.
- Post the application ticket lines in the result details so the receipt can repeat them settled or estimate.
- Rinsate litres on hand stays `Not published` with the engine reason (the card already does this at `:328`); do not invent a volume.

## Accessibility

- Keyboard path: map → Equipment desk → sprayer card → wizard step → dialog → confirm, with the label rows focusable in order, focus trapped in the wizard and dialog, and Escape returning focus to the sprayer card.
- No colour-only states: residue, expiry, buffer and REI each carry an icon and a word.
- Units everywhere: L/ac, L, ppm, days, mph, $ - tabular figures for money and quantities.
- The label sheet is a table with a text-only mode; the ticket can be copied as plain text.
- Reduced motion disables the tank-drain animation; the count is final.
- At 360 px the wizard, label sheet and rinsate drawer stack in one column with no horizontal overflow; buttons are 44 px; axe is clean on the wizard and spray dialog; label-row accessible names match their visible text ("Buffer: pass - 30 ft from water, 50 ft required").

## Player mental model and learnability

- **Prerequisites:** sprayers carry product; some products do not mix; labels set limits; neighbours notice drift.
- **Likely misconception:** a clean-looking tank is a clean tank. The card must show residue by product, not just `empty`, and the wizard must show cleaning as a paid, timed step.
- **First success:** spraying one field with every label row green and reading the ticket.
- **Teaching order:** label sheet, changeover, rinsate, pollinator notice, resistance.
- **Safe practice:** practice mode with a benign product; a spray can be previewed and cancelled; the illegal rinsate consequence is rehearsed only in a labelled trial, not posted.

## Usability risks

- **The unclean override is taken by accident** - prevention: it is never a default, names the contamination it will cause, and needs a second confirm; recovery: the contamination appears on the sprayer card with the application that caused it.
- **An expired pollinator notice is trusted** - prevention: notices show days remaining and cannot cover a bloom spray after expiry; recovery: a renotify button on the same panel.
- **A label block is read as a bug** - prevention: each block row states the rule in plain words and the product or stage involved; recovery: the sheet suggests the nearest legal alternative.
- **A storage quantity is trusted as real inventory** - prevention: stored product is labelled as storage records with its source; recovery: purchasing is the only way to add stock.
- **The illegal rinsate path is taken by default** - prevention: the legal paid path is the default, and the illegal option is distinct, states its detection risk and needs a second confirm; recovery: the legal record stays pending and can be paid later.
- **A blocked spray hides which row blocked it** - prevention: the spray button is disabled with the blocking row named under it; recovery: the sheet suggests the nearest legal alternative or the next window.
- **A pending disposal is read as done** - prevention: an unpaid rinsate record is `pending`, never `disposed`; recovery: the pending list keeps it until payment posts.

## Emotional experience and pacing

- **Before:** careful responsibility - the season starts with a machine and a jug.
- **During:** steady, methodical satisfaction - clean, check, apply, log.
- **After:** relief and quiet pride when standing stays neutral and no fines post.
- **Peak and ending:** the peak is a bloom spray with the notice valid, the buffer met and the ticket clean; the ending is the season compliance summary. Remove dread of hidden penalties: every risk is visible before it can happen.

## Juice and feedback moments

- **Changeover completes** (level 2): residue chips clear one by one and the tank reads `clean to load`; reduced motion: chips switch instantly; sound: a short rinse sound, opt-in.
- **Label sheet goes green** (level 1): each row ticks with its rule name, no colour alone; reduced motion: static ticks; sound: none.
- **Application ticket settles** (level 2): cost and efficacy lines settle in order; reduced motion: final lines; sound: one soft atomizer puff, opt-in.
- **Neighbour standing holds** (level 3): at season end the standing card shows a stable line with the count of clean applications; reduced motion: static card; sound: none.

## Open questions

- Is the illegal rinsate option educational when shown, or does it invite the wrong choice?
- Should pollinator notices be automatic for known apiaries, with the player only confirming?
- How much of the mode-of-action rotation should be taught here versus in the weed program?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every label check row shows pass, advisory or block with a plain-language reason before spraying.
- [ ] The unclean override is never a default and states the contamination consequence.
- [ ] Pollinator notices show validity and cannot cover a bloom spray after expiry.
- [ ] Rinsate disposal separates the legal paid path from the illegal one and keeps pending records.
- [ ] Stored product shows quantity, shelf life and efficacy, and never pretends to be purchased inventory.
- [ ] No raw tool name, engine id or JSON appears on the sprayer card, wizard or ticket; the sprayer, field, product and apiary are named as the player knows them.
- [ ] Rate and litres are bounded by the label range and stock on hand, unit-labelled and defaulted; an out-of-range entry explains itself at the field.
- [ ] Tank residue, notice validity and REI/PHI sit beside each choice, and an estimated efficacy is visibly distinct from a settled ticket line.
- [ ] A spray ends in an in-dialog receipt, and a test names it: a spray with incompatible residue cannot reach confirm until the cleanout is paid.

## Core dependencies (out of scope)

- Label rules, buffer math, drift deposition and resistance factors are engine authority.
- Sprayer-hygiene state (residue, contamination, notice coverage) and its costs are engine models.
- Neighbour complaint risk, inspection outcomes and fines are engine/Night rules.
- Pesticide catalog prices and storage efficacy curves are catalog/engine truth.
