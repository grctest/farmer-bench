# Hidden-pressure-threshold farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/16-hidden-pressure-threshold-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The Pest desk does publish a noisy per-field wildlife sign with age, a freshness percentage and a stale flag, the species cards carry the economic threshold and a real break-even money line, and the install tool refuses a below-payback control before cash moves. But the experience the prompt asks for is not there: the board prints the estimate as a decimal on four player surfaces and never shows a band word; no surface compares a field's sign with the economic threshold or recommends treat versus wait; wildlife controls are farm-wide rows with no field, no remaining efficacy and no history; and Install silently targets the first scouted field. A student can read a lot of numbers, but cannot walk the fence line, weigh a noisy sign against a money line and watch a treatment earn its keep.

## What the prompt asks for

- Noisy sightings with a source, a confidence and an age - always a band, never a hidden count.
- An economic threshold explained in money and damage, not just a number.
- A treatment recommendation exactly when the threshold is crossed, with its cost and expected benefit.
- A visible change after treatment: the pressure sign and the crop risk move, and the history records it.
- Determinism: the same seed reproduces the same pressure and the same decisions.
- No tooltip, alert or journal line that reveals the hidden pressure draw.
- A wildlife board of per-field cards with low/watch/over-threshold bands, the latest sighting age and a one-line recommendation.
- A sighting row: species or sign, band rather than count, confidence chip, age chip, source scout.
- A threshold meter with the economic line marked and a money label ("treatment pays above this line").
- A treatment dialog with the recommended action, its cost, the expected pressure reduction and a withdrawal or safety note, plus an in-dialog receipt with the band before and after.
- A scouting history timeline with the band at each point.
- An empty state that offers a scout, and "not scouted" as its own state rather than "low".
- A field picker that shows each field's latest sighting age and band, never a raw field id.
- Bands as words plus a shape, text values for the meter, keyboard paths and a 360 px layout.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Noisy sighting with source, confidence, age and band | partial | partial | partial | The chips show raw pressure, age, confidence and stale (`pest-desk.tsx:1034-1075`); there is no band and no source. The tool result has per-species noisy values (`registry/wildlife.ts:60-65,117-127`); the field desk and risk strip repeat the raw number (`field-desk.tsx:1531-1562`, `crop-plan.ts:350-364`). |
| Economic threshold in money and damage | partial | partial | partial | The species card prints `0.450` plus a break-even money line (`pest-desk.tsx:872-894`); the meter uses the action threshold and says the economic one is only in the scout result (`:1421-1424,1538-1543`). The triage threshold is numeric (`pest-triage-wizard.tsx:106-109,246-257`). |
| Treatment recommendation at the crossing, with cost and benefit | no | partial | partial | No recommendation on the board. The species table lists cost, efficacy and lasts with an Install button (`pest-desk.tsx:919-975`); the engine gates payback (`registry/wildlife.ts:139`, `wildlife.ts:696-705`). Triage lists catalogue values only (`pest-triage-wizard.tsx:276-280`). |
| Effect visible after treatment | no | no | partial | Installed controls show an id, a name, `habituation: not reported` and a disabled Remove (`pest-desk.tsx:976-1008`); the desk admits efficacy and days left stay not reported (`:1009-1013`). The engine computes them (`wildlife.ts:271-291`) and `get_wildlife_status` returns them as tool JSON (`registry/wildlife.ts:252-279`). |
| Determinism visible or testable | no | no | no | The pressure and observation are seeded (`wildlife.ts:202-269`); an e2e compares two sessions' records (`16-...e2e.ts:90-117`); no UI names the seed or a replay. |
| Never leak the hidden draw | no | partial | partial | Raw pressure is shown on four surfaces (`pest-desk.tsx:1043`, `field-desk.tsx:1541-1543`, `crop-plan.ts:358`, `pest-triage-wizard.tsx:436-438`). `get_wildlife_status` publishes `fieldDamageFactor` and hidden-fallback economics (`registry/wildlife.ts:204-251`). |
| Per-field board with band words and a recommendation | partial | no | no | A flat list of field chips with a badge count (`pest-desk.tsx:1022-1085`): no card, no band, no recommendation. Species cards are per species, not per field (`pest-plan.ts:1112-1151`). |
| Species sighting row | no | partial | partial | Species cards exist but carry no sighting (`pest-desk.tsx:848-1015`); per-species values appear only in tool output (`registry/wildlife.ts:60-65,117-127`). |
| Threshold meter with the money line | partial | no | no | `ThresholdMeter` draws a numeric pressure/threshold bar (`pest-desk.tsx:1666-1718`); it is used for crop pests, never wildlife, and has no money label. |
| Treatment dialog preview and receipt | partial | partial | no | The shared dialog has Details -> Review with a real dry-run preview (`action-dialog.tsx:470-559`, `dry-run.ts:27-57`) and a generic receipt (`:1043-1134`) that keeps settlement-key lines only (`settlement-preview.ts:37-50,63-70`). No threshold position, expected effect or band before/after. |
| Scouting history timeline | no | partial | partial | `scout_field` stores day, pressure, uncertainty, source and treatment (`field-work.ts:916-955`, `field-state.ts:147`); `get_info_network` publishes visits (`info-economy.ts:154-158`); nothing in `src/_astro` consumes it (grep), and the generic record browser is not a timeline (`records.ts:245-300`). |
| Empty state, "not scouted" and disabled reasons | partial | partial | no | Empty copy at `pest-desk.tsx:1028-1031`; unscouted fields are simply absent (`pest-plan.ts:1173`); disabled Install and Remove explain themselves only in `title` (`pest-desk.tsx:955-962,1000-1002`). |
| Field picker with sighting age and band, never a raw id | no | partial | partial | Install uses `wildlifeChips[0]` silently (`pest-desk.tsx:183-184,190-205,963-965`); the form's field option is the raw id (`entity-options.ts:141-157,176`). |
| Bounded treatment amount, unit, default from acres, live cost | partial | partial | no | Wildlife controls have no quantity - a fixed cost per acre shown in the table (`pest-desk.tsx:932-939`) - and no whole-field total before the dialog. The spray quantity path belongs to crop protection, not vertebrate pressure. |

Legend: yes = a designed surface exists; partial = raw or partial data is shown, or the path is incomplete; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: none of the player-facing findings. I re-checked each prior item at its cited code and each still reproduces. The one structural change is that `desks.ecology.wildlife` is now a typed catalogue view (`protocol.ts:2792-2795,3206-3222`) instead of an untyped passthrough; that types the species data the cards already read but adds no band, sighting, field attribution or history. The prior e2e pass on "a treatment changes the history" does not reflect a history surface: no `scoutingHistory` consumer exists in `src/_astro` (grep), and the only history-like render is the raw generic record browser (`records.ts:245-300`).

- **[Critical] The no-leak promise is already broken: the estimate is printed as a number and the tool layer publishes invertible derived values.** The wildlife scouting card prints `Pressure 0.42` per field (`pest-desk.tsx:1039-1045`); the field desk repeats it (`field-desk.tsx:1538-1545`), the field risk strip repeats it (`crop-plan.ts:350-364`), the triage problem picker prints it as a percent (`pest-triage-wizard.tsx:417-439`) and the shared meter prints pressure/threshold decimals (`pest-desk.tsx:1689-1704`). No surface says the value is a noisy estimate from signs. Worse, `get_wildlife_status` falls back to the hidden `wildlifePressure` when the sighting is stale and returns `fieldDamageFactor` plus per-control `economicThreshold`, `netBenefitCentsPerAcre` and `economicPayback` computed from it (`registry/wildlife.ts:204-251`); the install payback gate reads the same values (`wildlife.ts:691-705`). Every term except pressure is published, so the hidden draw can be solved from the tool output (F1/F2 in `prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/findings-and-fixes.md`). The engine/tool fix belongs to Core dependencies; the frontend can stop printing the raw estimate now.

- **[High] No band and no threshold comparison - the core judgment has no surface.** There is no low/watch/over-threshold vocabulary anywhere: grep for "over threshold" or "not scouted" in `src/_astro/src` returns nothing, and the only wildlife "band" is the beneficial release's `provisionalBand` (`pest-desk.tsx:674-676`). The board lists the aggregate pressure (`pest-plan.ts:1172-1192`) while the economic threshold lives in a separate species card as `0.450` (`pest-desk.tsx:872-879`); `wildlifeSpeciesCards` never reads the field observation, so species and field sign are never joined (`pest-plan.ts:1112-1151`). The only meter is the crop-pest action-threshold meter (`pest-desk.tsx:1421-1424,1537-1543`), and its copy says the economic threshold is "only in the scout result" - a dead end. Step 3 of the core loop ("compare the sign with the economic threshold") cannot be performed.

- **[High] The wildlife board has no field picker or per-field card; Install silently targets the first scouted field.** `scoutedFieldId` is just `wildlifeChips[0]?.fieldId` (`pest-desk.tsx:183-184`) and is prefilled into every Install (`:190-205,963-965`). Species cards are farm-wide and installed rows carry no field at all (`WildlifeControlRow` has no `fieldId`, `pest-plan.ts:688-697,748-757`). Because `allWildlifeStale` is true only when every field is stale (`pest-desk.tsx:185-186`), a fresh second field keeps Install enabled while the prefill can point at a stale first field. The species cap is also wrong: `card.installed` collects controls from every field and `capReached` compares that farm-wide count to the per-field cap (`pest-plan.ts:1117-1128,1129-1142`), although the engine enforces the cap per field (`wildlife.ts:681-683`). Four fields with one control each disable every Install. The field picker itself (`entity-options.ts:176`) renders `optionsFrom`'s raw id (`:141-157`), not "North 40 · last sighting 3 d · watch".

- **[High] There is no scouting history and no treatment receipt with a band before/after.** `scout_field` persists a bounded per-field entry with day, pressure, uncertainty, source and the treatment decision (`field-work.ts:916-955`, `field-state.ts:147`), and `get_info_network` publishes scouting visits (`info-economy.ts:154-158`), but nothing in `src/_astro` consumes `scoutingHistory` (grep returns no match). The only history-like render is the generic entity record browser (`records.ts:245-300`), which drops the entries into the pest record list because `PEST_KIND` matches "scout" (`pest-desk.tsx:54-55,161-163`) - raw entries, no timeline, no band, no treatment link. The treatment receipt is the shared `ReceiptStage` (`action-dialog.tsx:1043-1134`): `receiptCall` renders only settlement-key lines (`:985-1008`, `settlement-preview.ts:37-50,63-70`), so `install_wildlife_control`'s `economicThreshold`, `economicPayback` and `controlId` (`registry/wildlife.ts:164-176`) never appear; there is no band before, no "awaiting re-scout", no field in words and no worker/day audit.

- **[High] A treatment's effect can never be verified in the interface.** The installed-control list shows an id, the control name, `habituation: not reported` and an always-disabled Remove (`pest-desk.tsx:976-1008`); the desk's own note admits efficacy, days left and habituation "stay not reported until the projection carries them" (`:1009-1013`). The row renderer can show efficacy, days left, habituation and damage (`:813-843`), but the control record carries only `controlId`, `installedDay` and `installedYearIndex` (`wildlife.ts:709-714`), and the generic record projection has no derived fields (`records.ts:216-232`). The engine already computes decay and expiry (`wildlife.ts:271-291`) and `get_wildlife_status` returns per-control efficacy (`registry/wildlife.ts:252-279`), but only as tool output. After a re-scout the chip changes with no before/after and no explanation of the delay.

- **[High] Install is a dead end when nothing has been scouted, and disabled reasons are invisible.** With zero wildlife chips `allWildlifeStale` is false (`pest-desk.tsx:185-186`), so Install stays enabled (`:950-954`) even though there is no field to prefill (`:184`) and the engine will refuse with `BELOW_ECONOMIC_THRESHOLD` (`wildlife.ts:696-705`) after the player has filled the form; the card offers no scout action. Fields that were never scouted are simply absent from the board (`pest-plan.ts:1173`), so absence reads as zero pressure; there is no "not scouted" state anywhere. The empty copy is "No wildlife observation on any field. Scout to start a season log." (`pest-desk.tsx:1028-1031`) with no button. Disabled Install and Remove explain themselves only through `title` (`:955-962,1000-1002`), and an off-season species still offers Install (the season badge is at `:855-857`, but the button never checks `card.inSeason`).

- **[Medium] The threshold meter is a unitless number pair and the economic line is not on it.** `ThresholdMeter` renders "Pressure / threshold" with raw decimals, a fill, a notch and a status word (`pest-desk.tsx:1666-1718`); its `aria-valuetext` is the same numeric text (`:1704`). It is fed by `{pressure, actionThreshold}` for crop pests (`:1421-1424`) and never by the wildlife species threshold. The species card's money line (`:880-894`) is a separate paragraph on a separate surface and is never tied to a field's current sign. The triage preview repeats the numeric threshold text (`pest-triage-wizard.tsx:106-109,246-257`). There is no "treatment pays above this line" label anywhere.

- **[Medium] Species-level sightings are discarded and no sighting names its source scout.** `scout_wildlife` returns a seeded noisy value per species (`registry/wildlife.ts:60-65,117-127`, `wildlife.ts:232-269`), but the observation projection publishes only the aggregate maximum (`observe-alerts.ts:3959-3969`, `observe.ts:1206-1217`) and `wildlifeFieldChips` reads only that (`pest-plan.ts:1172-1192`). The species cards therefore cannot show a per-species sign. The chip names the field id (`pest-desk.tsx:1039`) but not who scouted it, although the scouting entry carries `source: 'walk'` (`field-work.ts:931`).

- **[Medium] "Confidence" is age, shown twice.** `confidencePct` is computed purely from observation age (`wildlife.ts:568-578`) and rendered next to the age chip as "confidence 80%" (`pest-desk.tsx:1064-1068`). The glossary describes wildlife pressure as a noisy estimate that ages (`glossary.ts:315-322`), so two different uncertainties - how noisy the sign was and how old it is - collapse into one label, and a fresh scout reads as 100% confidence even when the estimate is noisy.

- **[Medium] 360 px and target size are not met.** The species control table has five columns plus buttons and no overflow wrapper (`pest-desk.tsx:895-975`), unlike the weed table (`:1192`) and the harvest attribution table (`:485`); the Install buttons are `size="sm"` = `h-7` = 28 px (`:948`, `button.tsx:25`), and the quick actions are also `sm` (`:1152`), far below the 44 px target. The meter is a colour fill with numeric text, not a band word plus shape. Keyboard focus return from the action dialog to the field card is unverified static; there is no history to arrow through.

- **[Low] Determinism has no player surface and no band/no-leak test.** The pressure and observation are seeded (`wildlife.ts:202-227,232-269`), but no UI shows a seed, a replay or a same-seed comparison. The e2e determinism test compares raw entity records between two sessions (`ux_playwright/specs/extra-prompts/information/16-hidden-pressure-threshold-farmer.e2e.ts:90-117`), and the no-leak test checks only for JSON and the words "hidden draw|seeded pressure|true pressure", not the raw number (`:119-139`, marked `test.fail`). Unit tests cover chips, cards and the money line (`pest-plan.test.ts:456-493`) but no band or no-leak rule.

- **[Low] No withdrawal or safety note, and no honest "not published".** The triage preview's notes are bloom-pollinator and resistance only (`pest-triage-wizard.tsx:190-205`); the species card says nothing about re-entry, non-target risk or when a control should be removed. The catalogue has no such field (`observe.ts:629-656`), so the honest state is "not published", and it is absent.

- **[Low] "Economic threshold" is explained in the glossary but not where it is used.** The term is defined at `glossary.ts:300-307`, but the Pest desk has no link or tooltip, and the species card uses its own "Break-even pressure" wording (`pest-desk.tsx:872-879`). The Glossary dialog opens from the GameScreen utility row (`GameScreen.tsx:853`), not from the desk.

- **[Low] Header counts and removed controls mislead.** "Wildlife records: {countOf(/wildlife|trap/)}" (`pest-desk.tsx:315-317`) counts over `pestRecords`, whose `PEST_KIND` excludes the "control" kind (`:54-55,161-163`), so a farm with installed controls shows "Wildlife records: 0". Remove is permanently disabled (`:997-1004`) with no maintenance path, although the prompt's recovery asks for one.

## Proposed UX

- **Wildlife board, one card per field.** Header: the field in words ("North 40"), crop and acres. A band badge with word plus shape - Low (one bar), Watch (two), Over threshold (three plus a filled marker) - an age chip "3 days old", a confidence chip "sign confidence: fresh scout" and a source chip "walk scout" or the worker's name. A one-line recommendation: "Treatment pays: $18/acre benefit" / "Wait - sign is below the $14/acre line" / "Re-scout - this sign is 22 days old". A field never scouted gets a "Not scouted" card with a Scout button, not a missing row.
- **Sighting row** per species inside the card: species name, band, confidence, age, source, and an "estimate" tag on every row. Never a decimal.
- **Threshold meter** on the card and in the treatment dialog: a horizontal gauge with the current band as a marker carrying its word, the economic line labelled "treatment pays above this line", the money line "$14/acre control on a $900/acre crop", and the action threshold as a lighter notch labelled "advisory trigger" only if it stays. A text value under it: "Watch - below the $14/acre line".
- **Treatment dialog**: the recommended action (or "wait"), the cost for this field (acres x $/acre = total), the threshold position before and the expected position after labelled "expected", the expected reduction in band words with "attempts per night" as its unit, a withdrawal or safety note (or "not published"), and a confirm button. After the call a receipt stays until dismissed: control, field in words, cost, band before -> after or "awaiting re-scout", and the day.
- **History drawer** per field: a timeline of sightings and treatments with the band at each point, the worker, the day, the cost, and the actual result beside the expected one. Arrow-key navigable; it stacks to labelled rows at 360 px.
- **Field picker**: every option reads "North 40 - 120 ac - last scouted 3 d - watch", never `F-001`; a disabled option keeps its reason visible on its face.
- **Primary flow**: notice a fresh and an aging card -> open the field card -> read the band and the money line -> scout or treat -> confirm the deal -> re-scout -> see the band move with the old band ghosted behind.

## Data and server needs

- `src/_astro`: stop rendering `chip.pressure`; add a `wildlifeBand(chip, threshold)` helper in `pest-plan.ts` that consumes only the published noisy estimate and the published threshold and returns words plus a shape. The catalogue's `economicThreshold`, `cropValueCentsPerAcre` and `controls` already arrive (`pest-desk.tsx:177-182`, `pest-plan.ts:1004-1081`).
- `src/_astro`: add the per-field card and the history drawer. The scouting data is not on the desk today; `get_info_network`'s snapshot carries only visits and `latestObservedAt` (`info-economy.ts:154-158`), so the drawer needs a desk projection first.
- `src/_elysia`: extend the typed `WildlifeCatalogueView` / `TurnContext` with the per-field readouts the engine already holds - latest sighting day, the per-species values, and installed controls with `fieldId`, remaining efficacy, days left and expiry. The desk view is the typed place for it (`protocol.ts:2792-2795,3206-3222`), but the engine observation must publish the values first (Core dependencies).
- `src/_elysia`: carry a bounded `scoutingHistory` summary into the context so the history drawer is not tool-only. Today `scout_field` persists it (`field-work.ts:916-955`) and only `get_info_network` reaches part of it (`info-economy.ts:154-158`).
- `src/_astro`: the receipt should render non-money decision fields (`economicThreshold`, `economicPayback`, band before/after) with their labels instead of only settlement keys (`settlement-preview.ts:63-70`), or the install action should publish a receipt-shaped block the receipt can show verbatim.

## Accessibility

- Bands are words plus a shape, never colour alone; the meter's accessible name states the field, the band, the threshold and the money line: "North 40, watch, below the $14/acre treatment line". Today `aria-valuetext` is "0.42 / 0.3 - above" (`pest-desk.tsx:1704`).
- Costs carry currency units and "/acre"; the expected effect carries "attempts per night"; pressure is never read as a bare decimal.
- Text chips for age, confidence and source; tabular figures for money.
- 44 px targets: Install, Scout and History are 28 px today (`button.tsx:25`, `pest-desk.tsx:948,1152`).
- 360 px: the species table needs an overflow wrapper or a stacked definition list (`pest-desk.tsx:895-975`).
- Reduced motion: the band change ghosts the old band without a spring; sound is opt-in.
- Keyboard: board card -> Enter -> dialog -> Escape returns focus to the card; the history is arrow-key navigable. The action dialog is a Base UI dialog with focus management, but the return-to-card behaviour is unverified static.
- "Economic threshold" is explained once, in place: "the pressure level where treating costs less than the damage".

## Player mental model and learnability

- **Prerequisites:** the student knows signs are not counts and treatment costs money; the glossary already says wildlife pressure is a noisy 0-1 estimate that ages (`glossary.ts:315-322`) and defines the economic threshold (`:300-307`).
- **Likely misconception:** "the pressure number is how many animals there are". The board currently reinforces it by printing a decimal with no estimate tag (`pest-desk.tsx:1043`).
- **First success:** scouting one field, seeing a Watch band cross to Over threshold, treating, and watching the band fall on the re-scout.
- **Teaching order:** what a sign is -> how noisy it is -> what the money line means -> what a treatment costs -> what changed.
- **Safe practice:** a Practice mode with fixed sightings and free treatments, so the threshold can be explored without burning cash.

## Usability risks

- **A noisy sign is read as an exact count** - prevention: band word, shape and estimate tag on every sighting; recovery: a second scout narrows it.
- **The threshold is treated as a hard rule** - prevention: the meter says "treatment pays above this line", not a law; recovery: the dialog shows cost versus expected benefit.
- **Treatment is chosen before scouting** - prevention: Install is disabled with "Scout first: no sign for this field"; recovery: the dialog offers Scout.
- **Trust risk: the hidden draw leaks through a hint** - prevention: no raw number, bands only, and tool responses that publish booleans rather than cents; recovery: the player can report a suspicious value. This risk is live today (see Critical).
- **A missing sighting is read as zero pressure** - prevention: "Not scouted" is its own card, never "low" and never absent; recovery: the card offers Scout.
- **The expected drop is shown as fact** - prevention: the "expected" label and the history's actual result; recovery: re-scout.
- **A disabled control has an invisible reason** - prevention: the installed control or off-season product stays listed with the reason on its face; recovery: pick another field or control.
- **The wrong field is treated** - prevention: per-field cards and a named picker; recovery: change the field in the form and see the named field in the receipt.

## Emotional experience and pacing

- **Before:** the alert attentiveness of a walk at dusk - the board should read like tracks, not a dashboard.
- **During:** the judgment call between waiting and spending, made real by the money line.
- **After:** relief when the sign drops, or an honest lesson when it does not.
- **Peak and ending:** the peak is a field just over the line where the treatment clearly saves the crop; the ending is a history that reads like a season of good calls. Remove the feeling that the game is hiding a number you deserve to see - today it shows the number, which is worse.

## Juice and feedback moments

- **Threshold crossed** (level 2): the band badge steps up with a shape change and the recommendation card appears; reduced motion: static badge; sound: one low alert tone, opt-in.
- **Treatment applied** (level 2): the field card stamps the control and the cost; reduced motion: static; sound: a soft mechanical thunk, opt-in.
- **Pressure drops after re-scout** (level 3): the band falls with the old band ghosted behind; reduced motion: static comparison; sound: a short relieved chord, opt-in.

## Open questions

- Should a student see a numeric band, or only the low/watch/over-threshold words? Does a number help them learn the trade-off or recreate the count illusion?
- Is the threshold easier to understand as money per acre ("$14/acre on a $900/acre crop") or as damage avoided?
- How many days after treatment should the band change before it feels broken, and should the card show "awaiting re-scout - check after day 14" while it waits?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - Unmet: the install form prints argument keys (`field_id`, `control_id`) in mono (`action-dialog.tsx:906-909`), and the board prints raw field and record ids (`pest-desk.tsx:1039`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - Partial: `field_work` is dry-runnable (`registry.ts:235-247`) and the dialog forces Details -> Review (`action-dialog.tsx:470-489`) with a real dry run (`dry-run.ts:27-57`); but the card offers no cost or threshold before the form.
- [ ] The result is visible in the journal/inbox and can be inspected. - Partial: the generic receipt shows the call and cash (`action-dialog.tsx:1043-1134`) but no band, field or effect; the control appears only as an id row (`pest-desk.tsx:976-1008`).
- [ ] Every sighting shows its source, confidence and age as a band, never a hidden count. - Unmet: raw pressure (`pest-desk.tsx:1043`), no band, no source (`:1039`), and confidence is age (`wildlife.ts:568-578`).
- [ ] The economic threshold is visible and explained in money terms. - Partial: the species card shows `0.450` plus a money line (`pest-desk.tsx:872-894`), but it is never tied to a field and the meter uses the action threshold (`:1421-1424,1538-1543`).
- [ ] A treatment changes the pressure sign and the crop risk in the history. - Unmet: there is no history; the installed control shows no efficacy (`pest-desk.tsx:976-1013`), and the field chip changes only on a later scout (`pest-plan.ts:1167-1194`).
- [ ] The same seed reproduces the same sightings and treatment decisions. - Partial: the engine is seeded (`wildlife.ts:202-269`) and an e2e compares records (`16-...e2e.ts:90-117`), but no UI or band test demonstrates it.
- [ ] No raw pressure value, hidden draw, tool name or JSON appears on the board, meter or history; the band is the most precise value shown. - Unmet: raw pressure on four surfaces (`pest-desk.tsx:1043`, `field-desk.tsx:1541-1543`, `crop-plan.ts:358`, `pest-triage-wizard.tsx:436-438`), plus the tool-side oracle (`registry/wildlife.ts:204-251`).
- [ ] The threshold meter always shows the threshold in money and the current band in words, never colour alone. - Unmet: `ThresholdMeter` is numeric (`pest-desk.tsx:1666-1718`) with no money and no band.
- [ ] The treatment dialog shows cost, threshold position and the labelled expected effect before commitment, and a receipt after. - Unmet: the generic dialog shows the form and a dry-run preview (`action-dialog.tsx:470-559`); no threshold position or expected effect, and the receipt is settlement-only (`:985-1008`).
- [ ] With no sighting the board says "not scouted" rather than "low", and a disabled treatment states why. - Unmet: the empty copy is at `pest-desk.tsx:1028-1031`, "not scouted" does not exist (grep), and disabled reasons are only `title` (`:955-962,1000-1002`).
- [ ] A test names the determinism and no-leak rule: the same seed reproduces the same band, and no player surface contains the raw draw. - Unmet: there is no band test; the e2e compares raw records and checks only JSON/word patterns (`16-...e2e.ts:90-139,186-205`); unit tests stop at chips, cards and money (`pest-plan.test.ts:456-493`).

## Core dependencies (out of scope)

- Engine: publish a per-field wildlife band (or the per-species noisy values) in `wildlifeObservation` so the UI never derives a band from a raw figure; today only the aggregate is projected (`observe-alerts.ts:3959-3969`, `observe.ts:1206-1217`).
- Engine/tool layer: stop returning `fieldDamageFactor` and hidden-fallback `recommendations` from `get_wildlife_status` (`registry/wildlife.ts:204-251`), and stop using the hidden fallback in the install payback gate (`wildlife.ts:691-705`); publish booleans or bands instead (F1/F2 in `prompt_results/agent-extra-readiness/information/hidden-pressure-threshold-farmer/findings-and-fixes.md`).
- Engine: publish installed-control efficacy left, expiry and habituation in the control record (`wildlife.ts:271-291,709-714`), and a treatment outcome (band before/after) so the receipt and the history can be honest.
- Engine: publish the per-treatment audit trail (field, worker, day, cost, expected versus actual) if the history is to show workers and shifts.
- Engine: a withdrawal or re-entry note per control if the catalogue ever has one; until then the UI keeps an honest "not published".
- Scoring and settlement are untouched; the hidden pressure stays engine-owned.
