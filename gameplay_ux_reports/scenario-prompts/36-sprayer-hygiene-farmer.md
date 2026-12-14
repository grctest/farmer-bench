# Sprayer hygiene - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/36-sprayer-hygiene-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Sprayer care card exists on the Equipment desk with residue, stored product, notice validity, a changeover-required badge, a cleanout cost line and a rinsate drawer, but the changeover wizard, application ticket, apiary "fields in bloom / apiaries near" panel and a complete per-field label-check sheet are still absent.

## What the prompt asks for

- Run a clean fleet: register each sprayer, track what is loaded, and know the residue left in the tank by mode of action.
- Clean changeovers: switch loads only after a complete cleanout, with the cost visible before it posts.
- Dispose of rinsate legally: pay for proper disposal, and never let an illegal dump happen quietly or by default.
- Protect pollinators: notify apiaries before bloom sprays, and keep notices valid for their 30-day window with a renotify path.
- Stay inside the label: rate, crop, stage, buffer, wind, re-entry and pre-harvest rows checked before the pass, each as pass, advisory or block with a reason.
- Keep neighbours: understand drift, complaints and standing so a clean application feels like a good deed, not a form.
- Screens: Sprayer care card, Changeover wizard, Rinsate drawer, Pollinator-notice panel, Label-check sheet, Application ticket, suggestion cards, journal and inbox.
- Honesty: legal versus illegal rinsate disposal, storage records versus purchased inventory, and contamination after an unclean override are never hidden.
- Failure states: incompatible residue, expired notice, REI active, PHI crossing harvest, storage past shelf life, low wind - each with a next action and preserved inputs.
- Accessibility: full keyboard path, no colour-only residue or expiry, units everywhere, table mode for the label sheet, reduced motion, jargon explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sprayer care card: residue, stored product, notice badges, field REI/PHI, next legal action | partial | partial | partial | `sprayer-hygiene-card.tsx:102-159` residue by machine (mode in parentheses); no field REI/PHI or next legal action; `observation.ts:2450-2476`; `protocol.ts:3753-3772` |
| Register a sprayer and record stored product with shelf life | partial | partial | partial | `sprayer-hygiene-card.tsx:47-49` register button prefills only `action`; `:228-268` storage with expiry, days left and efficacy; `tool-form-overrides.ts:115-202`; engine `sprayer-hygiene.ts:192` and `:808` |
| Changeover wizard with cleanout cost before the clean button | partial | partial | partial | `sprayer-hygiene-card.tsx:129-135` raw badge, `:136-140` cost line, `:141-153` Clean button; no wizard steps; `observation.ts:2470-2475` shows only the first stored product with a code; `sprayer-hygiene.ts:276-289` |
| Rinsate drawer: litres, legal price, records, labelled illegal option | partial | partial | partial | `sprayer-hygiene-card.tsx:321-401`; litres on hand "Not published" at `:328-331`; legal price `:332-334`; illegal fine and detection `:335-339`; buttons target `machines[0]` only `:368-398` |
| Pollinator-notice panel with validity and expiry | partial | partial | partial | `sprayer-hygiene-card.tsx:270-319` notices with days left and expired badge, one global notify button; bloom alerts from generic alerts `:62-73`, `:300-308`; `apiary-desk.tsx:437-593` bloom calendar but no notice action |
| Label-check sheet before spraying | partial | partial | partial | `sprayer-hygiene-card.tsx:161-226` first field's inputs only; `observation.ts:2546-2585` and the reason at `:2602-2608`; hard gates in `registry-work-orders.ts:2036-2085`; `work-order-label-checks.ts:91` |
| Application ticket with settled or estimate lines, residue after, standing note | partial | partial | partial | Generic preview `action-dialog.tsx:208-217`, ticket only for settlement-shaped details `:275-305`; spray result has warnings, standing multiplier and notice flag `registry-work-orders.ts:2153-2158`; no spray ticket |
| Unclean override never a default and states contamination | partial | partial | partial | Refusal `registry-work-orders.ts:1864-1874`, override passed at `:2126`; reachable only as an extra form argument; contamination list `sprayer-hygiene-card.tsx:403-423` names the field and debit, not the application |
| Neighbour standing and drift complaints | partial | partial | partial | `neighbours-desk.tsx:300` counterparty panel; apiary channel `:725-760`; complaint risk is engine-side, not linked to a spray |
| Plan queue chain: clean -> notify -> spray | partial | partial | partial | `plan-tray.tsx` stages any action chain; no sprayer-specific steps or waits |
| Suggestion cards ("clean first", "renotify") | yes | n/a | n/a | `suggestions.ts:330-344` "Clean the sprayer"; `:346-356` "Renotify the apiary" |
| Sprayer alerts into the inbox and journal | partial | partial | partial | `sprayer-hygiene.ts:931` `sprayerHygieneAlerts` feeds `observe-views.ts:5065`; plain messages; no application-ticket line |

Legend: yes = directly supported by a player-facing surface; partial = the data or a fragment exists but the surface is incomplete; no = absent.

## Gaps

- No changeover wizard: the card jumps from the badge to the generic `manage_sprayer` form (`sprayer-hygiene-card.tsx:129-153`). There is no previous-load step, no next-load product choice, and no per-product incompatibility list - the projection stops at the first stored product that returns a code (`observation.ts:2470-2475`).
- The changeover badge prints the engine code raw, e.g. `UNCLEANED_CHANGEOVER` (`sprayer-hygiene-card.tsx:129-135`), with no product names, no mode names, and no plain-language reason.
- Register prefills only `action: 'register'` (`:47-49`); `machineId` stays a free-text field in the adapted schema (`tool-form-overrides.ts:142-146`), so the player types an id from memory instead of picking a machine.
- The rinsate drawer disposes for `sprayer.machines[0]` only (`sprayer-hygiene-card.tsx:368-398`); with two machines the player cannot choose which tank drains. Litres on hand cannot be shown because the seam carries no tank volume (`:328-331`), and a short-of-cash disposal has no pending record - `disposeRinsate` simply returns `INSUFFICIENT_FUNDS` (`sprayer-hygiene.ts:733-735`).
- No apiary panel tying bloom to notices: the Apiary desk Bloom tab lists field nectar windows and hive placement (`apiary-desk.tsx:437-593`) but has no field-apiary proximity or Notify action, while the card's notify form takes `fieldId` and `apiaryId` as free text (`tool-form-overrides.ts:154-159`). An expired notice row has no per-row renotify (`sprayer-hygiene-card.tsx:279-297`).
- The label sheet publishes only the first field's gate inputs (`observation.ts:2546-2585`; the reason is stated at `:2602-2608`): no per-field rows, no pass/advisory/block status, no wind row, no priced advisory cut.
- No spray application ticket: `settlementPreview` needs settlement-shaped keys (`settlement-preview.ts:175-183`) and `spray_field` returns none, so the preview shows only "Would change" and warnings (`action-dialog.tsx:275-305`).
- Contamination after an unclean override is visible on the card (`sprayer-hygiene-card.tsx:403-423`) but does not name the application or ticket that caused it.

## Proposed UX

- **Sprayer care card header:** machine name, residue chips per product with mode-of-action words, "clean to load", stored-product count, notice badges with the soonest expiry, and one "next legal action" button computed from the changeover and expired-notice state.
- **Changeover wizard (three steps):** step 1 previous load - the residue product, mode and last cleanout day; step 2 cleanout - cash, crew hours, water and the incompatible products named, with the Clean button disabled until the cost line has been read and cash is sufficient; step 3 next load - choose from stored products, see which are compatible, and confirm with the residue chips clearing.
- **Rinsate drawer:** machine picker, litres on hand when an authority exists (otherwise the honest "not published" line kept), legal price, the legal record list with Legal/Illegal and detected flags, and the labelled illegal option behind a second confirmation that restates fine x detection; a short-of-cash disposal becomes a pending row.
- **Apiary panel:** fields in bloom with the apiary nearest to each, notice validity in days, expired notices greyed with "expired - notify again" and one renotify button per row; entity pickers replace free-text ids.
- **Label-check sheet inside the spray dialog:** one row per check - crop, stage, rate, buffer, wind, REI, PHI, plant-back, resistance - each with pass, advisory or block and a sentence reason; a priced advisory is a number the player accepts or declines; a block cannot be overridden silently.
- **Application ticket:** field, product, rate, acres, cash cost, efficacy estimate, residue after and standing note, each line tagged settled or estimate, copyable as plain text.
- **Primary flow:** Equipment desk -> sprayer -> changeover (if needed) -> notice -> Spray a field -> label sheet -> preview -> ticket -> journal line.
- **Suggestion and plan:** keep the two existing cards (`suggestions.ts:330-356`) and let the plan tray stage "clean -> notify -> spray Field 5" with each step's wait.

## Data and server needs

- Extend `SprayerHygieneView` (`protocol.ts:3753-3772`) with the next legal action, a per-product incompatibility list, a pending rinsate row, and field-level notice coverage.
- Replace the bare `changeoverRequirement` string (`protocol.ts:3687`) with a structured record: code, incoming product, residue product, residue mode.
- Publish complete label-check rows per field, not only the first field's inputs (`observation.ts:2546-2585`), including wind, pass/advisory/block and the reason per row.
- Extend `PreviewResult.details` for `spray_field` with the label rows, cleanout state, pollinator coverage, standing multiplier, efficacy estimate and residue after, so the ticket can be built from settled keys (`protocol.ts:4039`).
- Add a tank-volume authority (or state explicitly that litres on hand is out of scope) so the rinsate drawer can show what is in the tank.
- Keep `redactSeeds`; machine, product, apiary and notice ids must survive redaction.
- The ai cockpit reads the same `manage_sprayer` status payload (`registry/sprayer-hygiene.ts:230-300`); a spray delta of residue, cash and contamination would make the calls inspectable without new engine work.

## Accessibility

- Keyboard path: farm map -> Equipment desk -> sprayer card -> clean/notify/rinsate -> form -> preview -> confirm; the action dialog traps focus with `useFocusTrap` (`action-dialog.tsx:72`).
- The card already labels its sections with `aria-label` (`sprayer-hygiene-card.tsx:102`, `:161`, `:228`, `:270`, `:321`, `:404`, `:425`, `:446`); keep that on every new panel.
- No colour-only states: residue, expiry, changeover and detection each need an icon plus a word; today they are text badges, and the illegal button relies on the destructive variant plus copy (`:384-396`).
- Units everywhere with tabular figures: `money()` on cash, `L`, `crew h`, `%` detection, days remaining - already the pattern (`:136-140`, `:286-295`).
- The label sheet is a table with a text-only mode; the ticket is copyable as plain text.
- Reduced motion: no animation exists today; any tank-drain or chip-clear animation must be optional with an instant final value.
- Glossary entries for REI, rinsate, buffer and mode of action now exist (`glossary.ts:644-673`); the card should link to them instead of printing raw codes.

## Player mental model and learnability

- **Prerequisites:** sprayers carry product between loads, some products do not mix, labels set limits, and neighbours and hives notice drift.
- **Likely misconception:** "a clean-looking tank is a clean tank" - the card must show residue by product, not a count; the "residue load" badge (`sprayer-hygiene-card.tsx:85-87`) counts machines, not products, and can read as one.
- **First success:** register a machine, record one product, see the changeover badge, clean the tank, watch it read "Clean to load", then spray a field.
- **Teaching order:** label sheet -> changeover -> rinsate -> pollinator notice -> resistance.
- **Safe practice:** practice mode with a benign product; a spray is previewed and cancelled; an illegal dump is rehearsed only in a labelled trial where the fine is shown, not posted.

## Usability risks

- **The unclean override is taken by accident** - prevention: it is never a default, it names the contamination it will cause, and it needs a second confirm; recovery: the contamination appears on the sprayer card with the application that caused it (today the card names only the field and debit, `sprayer-hygiene-card.tsx:403-423`).
- **An expired notice is trusted** - prevention: notices show days remaining and cannot count for coverage after expiry (`observation.ts:2489-2505`); recovery: a per-row renotify, which the card lacks (`sprayer-hygiene-card.tsx:279-297`).
- **A label block is read as a bug** - prevention: each row states the rule in plain words for the field in question; recovery: the sheet suggests the nearest legal alternative. Today only the first field's reasons print as "Block: ..." (`:220-224`).
- **Trust risk: a storage quantity is trusted as inventory** - prevention: the stored-product list says it is storage records with their source; recovery: buying is the only way to add stock. The engine reason exists (`observation.ts:2610-2614`) but is buried in the bottom Not published list (`sprayer-hygiene-card.tsx:445-457`).

## Emotional experience and pacing

- **Before:** careful responsibility - the season starts with a machine and a jug, and the card opens on an empty state that teaches the register step (`sprayer-hygiene-card.tsx:31-53`).
- **During:** steady, methodical satisfaction - clean, check, apply, log; the current generic form breaks that rhythm by asking for enum actions and typed ids (`tool-form-overrides.ts:115-202`).
- **After:** relief and quiet pride when the residue badge clears and the cleanout posts.
- **Peak and ending:** the peak is a bloom spray with the notice valid, the buffer met and the ticket clean - none of that is currently staged; the ending is the season compliance summary, which does not exist.

## Juice and feedback moments

- **Changeover completes** (level 2): the residue badge clears and the tank reads "Clean to load"; reduced motion: instant swap; sound: a short rinse sound, opt-in.
- **Cleanout cost line** (level 1): static, tabular, before the button - already present (`sprayer-hygiene-card.tsx:136-140`); keep it calm.
- **Rinsate disposal posts** (level 2): the new record slides into the drawer with its Legal badge and cost; an illegal record shows the fine only when detected; reduced motion: row appears; sound: none for the illegal path.
- **Bloom alert** (level 1-2): the alert text appears with the warning tone, never flashing (`:300-308`); reduced motion: static.
- **Label sheet goes green** (level 1): each row ticks with its rule name; reduced motion: static ticks.

## Open questions

- Is the illegal dump option educational when shown this prominently (`sprayer-hygiene-card.tsx:384-396`), or does it invite the wrong choice?
- Which authority should own tank volume so litres on hand can be shown - the hygiene seam or the spray work-order tank fill?
- Should the apiary notice panel live on the sprayer card or on the Apiary desk, which already owns bloom and hive placement (`apiary-desk.tsx:437-593`)?
- How much of the mode-of-action rotation should be taught here versus in the weed program?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every label-check row shows pass, advisory or block with a plain-language reason for the field being sprayed, not only the first field.
- [ ] The unclean override is never a default and states the contamination consequence.
- [ ] Pollinator notices show validity, cannot cover a bloom spray after expiry, and renotify from the row.
- [ ] Rinsate disposal separates the legal paid path from the illegal one, targets a chosen machine, and keeps a pending record when cash is short.
- [ ] Stored product shows quantity, shelf life and efficacy, and is labelled as storage records rather than purchased inventory.
- [ ] The changeover wizard shows cash, crew hours and water before the Clean button is enabled.

## Core dependencies (out of scope)

- Label rules, buffer math, drift deposition and resistance factors are engine authority (`work-order-label-checks.ts:91`, `registry-work-orders.ts:2036-2085`).
- Sprayer-hygiene state (residue, contamination, notice coverage) and its costs are engine models (`sprayer-hygiene.ts:39-47`).
- Neighbour complaint risk, inspection outcomes and fines are engine/Night rules.
- Pesticide catalog prices and storage efficacy curves are catalog/engine truth.
- Tank volume for "litres on hand" has no authority in the hygiene seam today (`sprayer-hygiene-card.tsx:328-331`).
