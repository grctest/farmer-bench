# Mineral and copper safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/75-mineral-copper-safety-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page's Mineral safety panel is a real engine projection with the copper band, dose, toxic threshold, margin, inventory kg, daily need, withdrawal chip and the sale-gate code (`animals-desk.tsx:704-860`), and copper assessment is a catalogued read-only verb (`action-catalog.ts:529-537`), but there is no dose sheet, no mineral lot picker, no cost preview, no flag source or age, and the mineral-dosing verb itself is unreachable from Guided Farm.

## What the prompt asks for

- **Read the mineral picture:** inventory, daily need, days of cover, deficiency flags, condition trend and copper band, without implying a diagnosis the engine cannot make.
- **Balance honestly:** dose `mineral-mix` or `sheep-mineral` from a real lot in kg, debit the lot, clear only truly corrected flags, and see the Night consume reserves.
- **Keep deficiency evidence honest:** flags come from persisted state; a player cannot invent a flag that creates a health or economic effect.
- **Respect copper:** assess read-only, then commit; a toxic dose books health and head loss, a vet cost, individual stamps or group treatment, and a 28-day withdrawal.
- **Live with withdrawal:** it blocks every live-animal and product outlet through the sale gate, with the release day visible.
- **Watch hazard interplay:** mycotoxin, abrupt feed switches, species cross-use and copper mismatch reach condition, mortality and observations without bypassing the safeguards.
- **Judge cost:** mineral purchases, inventory consumed, vet bills, condition, survival and terminal herd NAV through a second dosing cycle.
- Screens: Minerals card, copper-risk card, withdrawal chip on the sale ticket, condition trend, season summary, empty state.
- Lot picker filtered by species, each row naming product, kg left and expiry; an incompatible lot disabled with its reason.
- Dose is a bounded kg field (minimum and step from the lot, default the daily need) with the unit, remaining kg and cost beside it.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Minerals card with flags, inventory, need, copper band | partial | partial | partial | `MineralsPanel` `animals-desk.tsx:704-860`; band `:708-717`; inventory `:744-749`; need `:750-752`; flags `:770-778` |
| Copper band with reason, text first | partial | partial | partial | Band string with a tone regex `animals-desk.tsx:708-717`; sheep header `herd-plan.ts:1912-1916`; the only reason sentence is `copper.note` `animals-desk.tsx:852-854` |
| Toxic threshold and margin | yes | yes | partial | `animals-desk.tsx:725-743`; engine constants `livestock-nutrition.ts:85-111` |
| Assess copper read-only | partial | partial | partial | Catalog verb `action-catalog.ts:529-537` over `assess_copper_risk`; product + kg fields from the schema; no band preview in the dialog summary (`action-summary.ts:470-484`) |
| Dose minerals from a lot | no | no | no | `manage_livestock action=minerals` exists (`livestock.ts:97`); no catalog verb and `manage_livestock` is covered (`action-catalog.ts:2664-2700`) |
| Lot picker filtered by species | no | no | no | Inventory lot options exist (`entity-options.ts:341-371`), but no dose form exists to use them |
| Bounded kg with unit, remaining, cost | no | no | no | No dose sheet; `supplementMinerals` takes kg (`livestock-nutrition.ts:244-262`) |
| Flag source and age | no | no | no | Explicitly `Not published` (`animals-desk.tsx:856-861`) |
| Withdrawal chip and release day | partial | partial | partial | `animals-desk.tsx:780-836` (days left, until Day); sale gate withdrawal row `herd-plan.ts:870-882` |
| Withdrawal blocks every outlet | partial | partial | partial | Gate banner on animals, dairy and florist sell surfaces (`animals-desk.tsx:2010`, `dairy-desk.tsx:147`, `florist-bench.tsx:308`) |
| Condition trend | partial | partial | no | Condition gauge band (`animals-desk.tsx:565-593`); no trend sparkline for herds (only market closes, `market-desk.tsx:299`) |
| Attribution cap stated | partial | partial | partial | Badge when `gate.attributionCapped` is true (`animals-desk.tsx:837-843`; parse `herd-plan.ts:1384, :1419-1422`); engine cap `livestock-nutrition.ts:111` |
| Season cost summary | no | no | no | Generic `SeasonRecap` rows (`season-recap.tsx:51-120`); no mineral/vet/NAV lines |
| First-use explanations | partial | partial | n/a | `withdrawal`, `tmr`, `mycotoxin` in glossary (`glossary.ts:173-230`, `:158-163`); no copper or trace-mineral entry |
| In-dialog receipt | partial | yes | n/a | Shared stages `action-dialog.tsx:86-90`, `:883-981` |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- **No dose sheet.** The minerals action is only in the raw `manage_livestock` schema (`livestock.ts:97`), and because that tool is already covered by the catalog no specialist entry is built (`action-catalog.ts:2664-2700`), so a student can read minerals but never dose them.
- **No lot picker.** Inventory lots exist in the option builder (`entity-options.ts:341-371`) but are never offered for minerals; the panel shows one aggregate "Mineral on hand" kg (`animals-desk.tsx:744-749`), not lots with product, kg and expiry.
- **No dose preview.** There is no cost, expected flag change or reserve-after line anywhere; the panel is explicitly read-only (`animals-desk.tsx:862-866`).
- **The copper read is not a card.** The catalog verb accepts `productId` and `quantityKg` (`action-catalog.ts:529-537`), but the dialog has no copper-band preview and the summary switch has no case for it (`action-summary.ts:470-484`), so a student assesses blind and reads the answer in the receipt.
- **Flag provenance is missing.** The panel prints flags but says source and age are not published (`animals-desk.tsx:856-861`); the Night clears at most the oldest flag (`livestock-nutrition.ts:285-320`), and nothing on screen explains that "cleared" is a Night result.
- **Attribution cap is words, not a gate.** The UI shows the cap only if the gate publishes it (`animals-desk.tsx:837-843`), which per MN-01 it does not yet; the panel does not state the 100-head cap in words as a fallback.
- **Withdrawal is not on every ticket.** The chip is on the herd health and sell tabs, and the gate banner covers several sale surfaces, but the Market desk herd chips (`market-desk.tsx:704-711`) carry no withdrawal state.
- **No condition trend.** `ConditionGauge` shows one band (`animals-desk.tsx:565-593`); no herd sparkline or copper band marked on a line.
- **No cost view.** Vet cost, mineral purchases and NAV effects are not grouped in the season recap.
- **Copper glossary is missing.** "Withdrawal" and "TMR" are explained (`glossary.ts:173-230`) but "copper band", "trace mineral" and "attribution cap" are not.

## Proposed UX

- **Keep one card, split it into three earned rows** on the herd Health tab: "Deficiencies" (flags with age when published), "Reserve" (lots, daily need, cover days), "Copper" (band, margin, toxic line, species sensitivity badge). No new panel for each.
- **Dose sheet (bottom sheet on the card):** lot picker rows "Cattle mineral-mix · 12 kg left · expires day 240" with a species-incompatible row disabled and its reason inline; a kg field bounded by lot, minimum 0.5, step 0.5, default the daily need; "after this dose: reserve 10.5 kg, cost $18.00" beside it; expected flags to clear, labelled "estimate".
- **Review stage:** lot, kg, cost, flags expected to clear, copper band and a possible withdrawal on one screen; Back keeps the lot and kg; confirmation restates the 28-day withdrawal when the band is high.
- **Copper card:** species and product pickers, a kg field, and a live read-only band with its reason ("Caution: sheep dosed with cattle mineral") before the commit button; the band comes from the engine assessment (`livestock-nutrition.ts:685-710`), never computed in the client.
- **Withdrawal chip:** one component on the herd header, every sale ticket and the Market herd chips: days left, product, release day, link to the health board.
- **Condition trend:** a small sparkline with a text summary and the copper band marked, or an honest "history not published" line until the engine stores it.
- **Night result receipt:** "Iron cleared; selenium still low. Reserve -1.5 kg. Condition -2. Vet $42.00. Withdrawal until day 240." - in the dialog until dismissed.
- **Primary flow:** Animals -> herd -> Health -> Minerals card -> Dose -> lot -> kg -> Review -> Confirm -> receipt -> withdrawal chip -> sale ticket re-check.

## Data and server needs

- Project per-lot mineral inventory with product, kg and expiry from the inventory lots already in `TurnContext`; the aggregate kg (`animals-desk.tsx:744-749`) is not enough for a lot picker.
- Add a catalog verb over `manage_livestock action=minerals` with curated fields (product, lot, kg, clear flags) so the dose form is not a raw schema.
- Project the copper assessment result (`assessCopperRisk`, `livestock-nutrition.ts:685-710`) into the assess-copper preview so the band and reason show before commit.
- Project per-flag source and age from `HerdMineralState` (`lastSupplementedYearIndex/Day`, `livestock-nutrition.ts:228-236`) or keep the honest not-published line.
- Expose `attributionCapped` on the sale gate (MN-01) and keep the UI's existing conditional badge (`animals-desk.tsx:837-843`) honest until it lands.
- Add mineral, vet and withdrawal lines to the season recap aggregates.
- Keep the toxicity draw and per-head stamp internals out of the UI; show only the settled head loss, vet cost and withdrawal window.

## Accessibility

- Keyboard: Minerals card -> Dose -> lot row -> kg field -> Review -> Confirm -> receipt; focus trapped and returned to the card (`action-dialog.tsx:215-228`).
- Copper band and withdrawal carry an icon and a word; the band's accessible name states the band word, not only its colour.
- Units always: kg, mg/head, mg/kg, head, days and cents with tabular figures.
- The kg field has a text input beside the stepper, with min, max and the lot remaining in its hint.
- At 360 px the sheet is one column with 44 px lot rows and steppers, and a sticky Confirm.
- Reduced motion removes the band pulse; the band text remains. Sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** animals need small amounts of minerals; too much copper hurts sheep; a treated animal's products may need time before sale.
- **Likely misconception:** "More minerals is always better." Copper has a narrow safe band and sheep are far more sensitive; the band must appear before the dose, and the first toxicity must be explained, not just penalized.
- **First success:** clearing one deficiency flag with one honest dose and seeing the Night result.
- **Teaching order:** flags and lots, then a dose, then the Night result, then copper assessment, then a toxic outcome, then withdrawal.
- **Safe practice:** practice herd; copper assessment is read-only; a dose is previewed; the withdrawal is visible before any sale.

## Usability risks

- **A mineral dose is given to the wrong species** - prevention: lots filter by species and the copper band appears before Confirm; recovery: the outcome card explains toxicity and the withdrawal.
- **A flag is assumed cleared when it is not** - prevention: only the Night result clears a flag, with a timestamp; recovery: the flag history shows the dose and the result.
- **Withdrawal is discovered at sale** - prevention: the chip is on the header, the Market herd chips and every ticket; recovery: the release day and blocked outlets.
- **Trust risk: the attribution cap silently changes the gate** - prevention: when the cap applies, the card says how many head are stamped and how many are group-treated; until the engine exposes it, the card states the cap in words; recovery: the gate code explains the block.
- **A missing lot balance reads as an empty lot** - prevention: an unpublished balance shows "balance not published", never 0 kg; recovery: the inventory panel lists the lot's last known count.
- **The copper confirm is disabled with no visible reason** - prevention: the confirm names the failing input; recovery: the band reason is one line and the kg field is focused.

## Emotional experience and pacing

- **Before:** careful attention, like reading a chart.
- **During:** a precise, slightly tense dose decision, sharper at the copper card.
- **After:** quiet satisfaction at a cleared flag; real alarm and responsibility after a toxicity.
- **Peak and ending:** the first fully balanced herd is the peak; the season cost summary is the ending. Remove the feeling of random loss: every flag and every death has a named cause.

## Juice and feedback moments

- **Flag cleared** (level 2): the flag fades with a "cleared on day N" note; reduced motion: static text swap; sound: none.
- **Copper caution band** (level 1): the band appears with its reason as the kg changes; reduced motion: static band; sound: none.
- **Toxicity booked** (level 2): the outcome card settles on head lost, vet cost and withdrawal; reduced motion: static card; sound: one low tone, opt-in.
- **Withdrawal released** (level 3): the chip turns to "released" and the sale re-enables; reduced motion: static; sound: one warm tone, opt-in.

## Open questions

- Should copper risk be shown as a band, a number, or a story warning?
- How should the attribution cap be explained so a student sees why a group treatment blocks more than expected?
- Is a mineral deficiency best taught by a visual animal cue or by a lab-style report?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Deficiency flags show their source and age, or an honest not-published line, and change only with an engine timestamp.
- [ ] A mineral dose shows lot, kg and cost, and the Night result says which flags cleared.
- [ ] Copper risk is shown read-only before any dose, with the reason.
- [ ] A toxic dose shows head lost, vet cost and the 28-day withdrawal, and the withdrawal blocks every outlet.
- [ ] A species/product mismatch is prevented or explained before it is committed.
- [ ] The 100-head attribution cap is stated where it applies, with its sale-gate consequence.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or product id appears on the dose sheet or copper card; lots are chosen from labelled rows.
- [ ] Dose kg is bounded by the lot and species rule, unit-labelled and defaulted, with the remaining kg and the cost beside it.
- [ ] An incompatible lot is disabled with its reason, and a missing balance reads "not published", never 0 kg.
- [ ] The review shows lot, kg, cost, flags, the copper band and any possible withdrawal before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px both cards have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the Minerals card.

## Core dependencies (out of scope)

- Mineral balancing, deficiency validation, copper assessment and consequences, withdrawal days and sale-gate authority are engine-owned (`livestock-nutrition.ts`, `livestock-sale-gate.ts`); the UI displays their results.
- The gate not having an `attributionCapped` field (MN-01) is an engine gap; until it exists the UI states the cap in words and does not simulate a gate outcome.
