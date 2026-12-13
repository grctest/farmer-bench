# Sprayer hygiene - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/36-sprayer-hygiene-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine models sprayer residue, changeover refusal, rinsate disposal, pollinator notices and storage, and the pest desk plus spray form expose pieces of the label context, but no surface shows sprayer hygiene: there is no sprayer card, changeover wizard, rinsate drawer, pollinator-notice panel, label-check sheet or application ticket, and `manage_sprayer` is one generic specialist form.

## What the prompt asks for

- Run a clean fleet: register each sprayer, track what is loaded, and know the residue left in the tank by mode of action.
- Clean changeovers: switch loads only after a complete cleanout, with the cost visible before it posts.
- Dispose of rinsate legally: pay for proper disposal and never let an illegal dump happen quietly.
- Protect pollinators: notify apiaries before bloom sprays and keep notices valid for their 30-day window.
- Stay inside the label: rate, crop, stage, buffer, wind, re-entry and pre-harvest intervals checked before the pass.
- Keep neighbours: understand drift, complaints and standing so a clean application feels like a good deed.
- Screens: Sprayer care card, Changeover wizard, Rinsate drawer, Pollinator-notice panel, Label-check sheet, Application ticket, suggestion cards, journal and inbox.
- Honesty: the difference between legal and illegal rinsate disposal, and any contamination penalty that posts after an unclean overridden spray, are never hidden.
- Failure states: incompatible residue, expired notice, REI active, PHI crossing harvest, storage past shelf life, low wind - each with a next action and preserved inputs.
- Accessibility: full keyboard path, no colour-only residue or expiry, units, table mode for the label sheet, reduced motion, explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sprayer care card: residue by mode of action, stored product, notices, REI/PHI, next legal action | partial | partial | partial | `equipment-desk.tsx:758-807` machine dossier only; `sprayer-hygiene.ts:53-107` record shapes; no hygiene surface in `src/_astro` |
| Register a sprayer and record stored product with shelf life | partial | partial | partial | `manage_sprayer` specialist form (`action-catalog.ts:1249-1264`); engine `registerSprayer` (`sprayer-hygiene.ts:192`), `inventoryPesticide` (`:808`) |
| Changeover wizard with cleanout cost before the clean button | no | partial | partial | `sprayChangeoverRefusal` (`sprayer-hygiene.ts:265`), `cleanSprayer` (`:589`), cost constants `:39-42`; no UI |
| Rinsate drawer: litres, legal price, records, labelled illegal option | no | partial | partial | `disposeRinsate` (`sprayer-hygiene.ts:699`), legal and illegal constants `:44-46`; no UI |
| Pollinator-notice panel with validity and expiry | partial | partial | partial | Apiary channel in `neighbours-desk.tsx:630-675`; bloom warning in `pest-triage-wizard.tsx:194-200`; `notifyPollinators` (`sprayer-hygiene.ts:775`), `pollinatorNoticeActive` (`:867`) |
| Label-check sheet before spraying: rate, buffer, wind, REI, PHI, plant-back, resistance | partial | partial | partial | Pest triage shows threshold, resistance, window and wind (`pest-triage-wizard.tsx:249-275`); hard gates live in `spray_field` (`field-work.ts:369-390`); no pre-flight sheet |
| Application ticket with settled or estimate lines | partial | partial | partial | Action preview and outcome (`action-dialog.tsx:249-357`); `lot-quality.ts:160-172` PHI flag; no spray ticket |
| Unclean override never a default and states contamination | partial | partial | partial | Engine refusal and override keys (`sprayer-hygiene.ts:367-440`); the UI only exposes raw arguments (`action-dialog.tsx:200-210`) |
| Neighbour standing and drift complaints | yes | partial | partial | `neighbours-desk.tsx:280-299` counterparty panel and community reputation; complaint risk engine-side |
| Plan queue chain: clean -> notify -> spray | partial | partial | partial | `plan-tray.tsx` stages any action chain; no sprayer-specific steps or waits |
| Sprayer alerts into the inbox | partial | partial | partial | `sprayerHygieneAlerts` feeds the inbox on the server side; the alert text is generic in `journal-panel.tsx:346-363` |

Legend: yes = directly supported by a player-facing surface; partial = the data or a fragment exists but the surface is incomplete; no = absent.

## Gaps

- No sprayer hygiene component exists anywhere in `src/_astro/src`: no residue chips, notice badges, rinsate records or stored-product list.
- `manage_sprayer` is one generic specialist tool with a free-text `action` (`tools/registry/sprayer-hygiene.ts:48-53`); Guided Farm renders it as an unlabeled form with every optional argument, which is not a changeover or disposal flow.
- No changeover wizard, so the paid, timed cleanout (`CLEANOUT_COST_CENTS`, labour hours and water at `sprayer-hygiene.ts:39-41`) is never shown before the clean.
- No rinsate drawer, so the legal path and the illegal path with its detection risk and fine (`:44-46`) are indistinguishable in the UI.
- No pollinator-notice panel: notices have no days-remaining display and no renotify action, though the engine tracks a 30-day validity (`:47`, `:867`).
- No label-check sheet before the spray. PHI, REI, buffer, wind and plant-back gates appear only as refusal codes after submit (`field-work.ts:369-390`), and the pest triage wizard covers only the pest side.
- No application ticket separating settled cost from estimated efficacy, and no residue-after line.
- Stored pesticide is not shown as storage records versus purchased inventory, so a quantity can look like real stock.
- No sprayer-specific plan chain and no suggestion card such as "tank residue is incompatible - clean first".
- "REI", "rinsate", "buffer" and "mode of action" have no glossary entries; only PHI does (`glossary.ts:142-147`).

## Proposed UX

- **Sprayer care card (Equipment desk, sprayer selected):** machine name, residue chips by mode of action with their product names, stored product with shelf life, notice badges with days remaining, field REI/PHI, and the next legal action as one button. An unregistered sprayer shows "Register this machine to begin" and the empty state from the prompt.
- **Changeover wizard (three steps):** previous load -> cleanout (cost, water, labour and time shown before the Clean button enables) -> next load. Incompatible residue is a blocking row with the products named.
- **Rinsate drawer:** litres on hand, the legal disposal price, the legal record list, and a clearly labelled illegal option with its detection risk and fine - never a hidden default.
- **Apiary panel:** fields in bloom, apiaries near each field, notice validity with days remaining, and expired notices greyed with "expired - notify again" plus one renotify action.
- **Label-check sheet (inside the spray dialog):** every check as a row - crop, stage, rate, buffer, wind, REI, PHI, plant-back, resistance - with pass, advisory or block and the reason in words. A priced advisory shows the number the player accepts or declines; a block cannot be overridden silently.
- **Application ticket:** field, product, rate, acres, cost, efficacy note, residue after and standing note, each line labelled settled or estimate.
- **Suggestion cards:** "Tank residue is incompatible with the next product - clean first", "A notice expires in 3 days - renotify before bloom".
- **Plan queue chain:** "clean -> notify -> spray Field 5" with each step's wait.
- **Primary flow:** Equipment desk -> sprayer -> changeover -> apiary notice -> spray dialog -> label sheet -> application ticket.

## Data and server needs

- Project `SprayerHygieneState` (`sprayer-hygiene.ts:107-136`) into `DeskViews` (`protocol.ts:931-962`) as a typed `SprayerHygieneView`: machines, residue, stored product, notices, rinsate and boom spills.
- Add guided verbs in `action-catalog.ts` for `manage_sprayer` operations (register, inventory, clean, dispose, notify, status) rather than one free-text action.
- Extend `PreviewResult.details` for `spray_field` with the label-check rows, pollinator coverage, cleanout state and the priced advisory cut.
- Carry the notice validity and the next legal action on the sprayer card so an expired notice cannot silently cover a bloom spray.
- Add a glossary entry for REI, rinsate, buffer, mode of action and resistance.
- Keep `redactSeeds`; machine, product and notice ids must survive redaction.

## Accessibility

- Keyboard path: farm map -> Equipment desk -> sprayer card -> wizard step -> dialog -> confirm; `useFocusTrap` covers the action dialog (`action-dialog.tsx:64`).
- No colour-only states: residue, expiry, buffer and REI each carry an icon and a word.
- Units everywhere: L/ac, L, ppm, days, mph, $, with tabular figures for money and quantities.
- The label sheet is a table with a text-only mode; the ticket can be copied as plain text.
- Reduced motion disables the tank-drain animation; the count appears final.
- Explain "buffer", "REI", "PHI", "rinsate" and "mode of action" on first use.

## Player mental model and learnability

- **Prerequisites:** sprayers carry product, some products do not mix, labels set limits, and neighbours notice drift.
- **Likely misconception:** "A clean-looking tank is a clean tank." The card must show residue by product, not just "empty", and the wizard must show that cleaning is a paid, timed step.
- **First success:** spraying one field with every label row green and reading the ticket.
- **Teaching order:** label sheet -> changeover -> rinsate -> pollinator notice -> resistance.
- **Safe practice:** practice mode with a benign product; a spray can be previewed and cancelled; an illegal rinsate choice is rehearsed only in a labelled trial where the consequence is shown, not posted.

## Usability risks

- **The unclean override is taken by accident** - prevention: it is never a default, it names the contamination it will cause, and it needs a second confirm; recovery: the contamination appears on the sprayer card with the application that caused it.
- **An expired pollinator notice is trusted** - prevention: notices show days remaining and cannot count for coverage after expiry; recovery: a renotify button on the same panel.
- **A label block is read as a bug** - prevention: each block row states the rule in plain words and the product or stage involved; recovery: the sheet suggests the nearest legal alternative.
- **Trust risk: a storage quantity is trusted though it is not real inventory** - prevention: stored product is labelled as storage records with its source; recovery: purchasing is the only way to add stock, and a discrepancy is reported.

## Emotional experience and pacing

- **Before:** careful responsibility - the season starts with a machine and a jug.
- **During:** steady, methodical satisfaction - clean, check, apply, log.
- **After:** relief and quiet pride when the standing stays neutral and no fines post.
- **Peak and ending:** the peak is a bloom spray with the notice valid, the buffer met and the ticket clean; the ending is the season compliance summary. Remove dread of hidden penalties - every risk is visible before it can happen.

## Juice and feedback moments

- **Changeover completes** (level 2): residue chips clear one by one and the tank reads "clean to load"; reduced motion: chips switch instantly; sound: a short rinse sound, opt-in.
- **Label sheet goes green** (level 1): each row ticks with its rule name, never colour alone; reduced motion: static ticks; sound: none.
- **Application ticket settles** (level 2): cost and efficacy lines settle in order to their exact values; reduced motion: final lines; sound: one soft atomizer puff, opt-in.
- **Neighbour standing holds** (level 3): at season end the standing card shows a stable line with the number of clean applications; reduced motion: static card; sound: none.

## Open questions

- Is the illegal rinsate option educational when shown, or does it invite the wrong choice?
- Should pollinator notices be automatic for known apiaries, with the player only confirming?
- How much of the mode-of-action rotation should be taught here versus in the weed program?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every label-check row shows pass, advisory or block with a plain-language reason before spraying.
- [ ] The unclean override is never a default and states the contamination consequence.
- [ ] Pollinator notices show validity and cannot cover a bloom spray after expiry.
- [ ] Rinsate disposal clearly separates the legal paid path from the illegal one and keeps pending records.
- [ ] Stored product shows quantity, shelf life and efficacy, and never pretends to be purchased inventory when it is not.

## Core dependencies (out of scope)

- Label rules, buffer math, drift deposition and resistance factors are engine authority.
- Sprayer-hygiene state (residue, contamination, notice coverage) and its costs are engine models.
- Neighbour complaint risk, inspection outcomes and fines are engine/Night rules.
- Pesticide catalog prices and storage efficacy curves are catalog/engine truth.
