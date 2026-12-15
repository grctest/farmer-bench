# Sheep / small-ruminant farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a sheep herd page already carries Home, Feed, Wool, Grazing, Health, Breeding, Sell and History tabs, a wool readout with an annual-clip gate, herd-work drenching with resistance, pasture rotation and guardian-dog protection, but the shearing and drench dialogs are generic forms, the Sell tab has no wool or lamb ticket, the Protection panel belongs only to the guardian herd, and no season recap of fleece, lamb crop and cost exists.

## What the prompt asks for

- A flock readout: days to shearing, hoof and drench due dates, body condition, pasture cover, predator risk, care reasons and the next enabling action.
- Acquire and pasture: buy ewes, a ram or a guardian dog, and see species, age, weight, fence and pasture capacity before the trailer arrives.
- Chores: register species detail, do hoof and parasite checks, walk the guardian dogs, and keep feed, water and copper-safe minerals right.
- Procedures: tag, castrate, trim hooves, dental checks and dehorn, with operator skill, cost and complication risk visible.
- Health and shearing: FEC-test, drench on evidence, vaccinate, treat with withdrawal, and shear once a year without double-clipping the wool lot.
- Predation and pasture: install controls, dispose of dead stock, rotate within rest and residual limits, keep stocking density honest.
- Sell and close: wool and lamb lots through the right outlets, with a season recap of fleece, lamb crop and cost.
- A Flock screen reachable from a Sheep card, with suggestion cards, journal lines, inbox results and a chore list.
- Mob, paddock, dog and animal-group pickers with head count and class; bounded whole-number quantities with unit chips; defaults from the suggested mob, evidenced product and next ready paddock.
- Accessibility: full keyboard path, icon-plus-word status, units everywhere, text summaries for charts, reduced motion, 8th-grade copy, 360 px with no sideways scroll and axe-clean tabs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sheep/flock page with tabs | yes | yes | partial | Sheep module: Home, Feed, Wool, Grazing, Health, Breeding, Sell, History (`herd-plan.ts:1072`); tab dispatch `animals-desk.tsx:1968` |
| Flock readout (condition, wool, pasture, predator) | partial | partial | partial | Header facts push copper band, fly risk, condition (`herd-plan.ts:1878`); Wool panel `animals-desk.tsx:1156`; pasture board `:3109` |
| Chores: hoof, parasite, dog walk | yes | yes | partial | `perform_species_chore` chore list (`species-husbandry.ts:48`) with hoof_check `:199` and parasite_check `:206`; `speciesChores` card `animals-desk.tsx:3115` |
| Procedures with skill, cost, complication | partial | yes | partial | Routine procedure verbs over `manage_livestock` (`action-catalog.ts:114`, mapped at `:477`); cost and skill come from the engine form |
| FEC test and evidence-based drench | partial | yes | partial | `herd-work-drench` derives the egg count from the last test (`herd-work.ts:29`, `:181`); resistance in `HerdWorkDeskView` (`protocol.ts:3861`) |
| Shearing once a year, one wool lot | partial | yes | partial | Shear verb (`action-catalog.ts:611`) over the engine clip authority (`livestock-husbandry.ts:2022`); a second clip is `ALREADY_SHEARED` (`:2056`); Wool panel shows the annual gate (`animals-desk.tsx:1181`) |
| Copper-safe minerals | yes | yes | partial | Copper band on the Wool panel (`animals-desk.tsx:1186`) and `assess-copper` verb (`action-catalog.ts:529`) |
| Pasture rotation with rest and residual | partial | yes | partial | Pasture board paddocks (`protocol.ts:1750`), reserves card (`animals-desk.tsx:2462`); here-herd row says paddock rest is not on the herd row (`:1706`) |
| Predation controls and guardian dog | partial | yes | partial | Protection panel exists only on the guardian herd tab (`animals-desk.tsx:1331`, `herd-plan.ts:1121`); `manage_predation` is a tool (`predation.ts:27`) |
| Wool/lamb sale outlets with gate | partial | partial | partial | Sell tab shows the gate, minerals and cull quote only (`animals-desk.tsx:2008`); the wool lot sells through the general sale wizard, which classifies it as livestock (`grain-sale-wizard.tsx:20`) |
| Season recap of fleece, lamb crop, cost | no | no | no | No sheep-specific recap rows exist in `season-recap.tsx` |
| Bounded, unit-labelled pickers and quantities | partial | yes | partial | Herd/mob pickers in `animal-care-wizard.tsx:33`; quantity hints from `action-fields.ts` |
| Withdrawal/standstill gate on every outlet | yes | yes | partial | Shared `SaleGateBanner` (`sale-gate-banner.tsx:35`) fed by `saleGate` (`herd-plan.ts:853`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The Flock page exists but the map shows only a generic herd tile; there is no Sheep card that opens the flock with its own summary (`farm-board.tsx:206`).
- The Wool tab reads grade, fleece age, annual clip and copper, but shows no shearing date, no clip weight, no wool-lot link and no heat-relief chip (`animals-desk.tsx:1156`).
- Shearing is a generic husbandry form; the preview does not name the one-lot outcome or the annual gate, so the `ALREADY_SHEARED` refusal arrives after submit (`livestock-husbandry.ts:2056`).
- The drench dialog does not show the FEC count, the resistance cost or withdrawal days before commit; resistance lives on a separate herd-work card (`protocol.ts:3861`).
- The Protection panel is only reachable on the guardian herd; the sheep herd never shows predator risk or the dog assigned to it (`herd-plan.ts:1121`, `animals-desk.tsx:1331`).
- The Sell tab has no wool, lamb or cull tickets and no outlet comparison; the wool lot is sold from the Market wizard with a generic "Sell livestock" title (`grain-sale-wizard.tsx:20`).
- Paddock rest and residual are not on the Grazing tab; the panel says the herd row carries no paddock id (`animals-desk.tsx:1705`), so the player must leave the flock to rotate.
- No season recap of fleece, lamb crop and cost, and no suggestion card for shearing due or worm burden (`suggestions.ts:100`).
- The glossary has drench resistance (`glossary.ts:909`), residual (`:268`) and colostrum (`:181`), but no wool/micron or FEC entry.

## Proposed UX

- Add a **Sheep card** on the farmstead map that opens the Flock screen with a one-line summary (ewes, lambs, condition, wool length, pasture days, predator flag) and the next due chore.
- Keep the eight tabs but make **Wool** a shearing card: fleece length, shearing date, the annual gate with the last clip date, the wool lot with grade and weight, and the heat-relief chip. One primary verb: Shear; when gated it reads "Already shorn this year - next clip day 210" on its face.
- Make **Health** carry the FEC result, the resistance meter, withdrawal clocks and the drench verb in one place, with the drench preview showing the egg count, resistance cost, withdrawal days and cash before → after.
- Move **Predation** onto every flock as a compact card: risk band, installed controls, the guardian dog assigned with its condition, and dead-stock disposal; the dog card links to its own herd page.
- Put **paddock rest, residual and stocking density** on the Grazing tab from the pasture slice, with a "Graze" action and a rotation warning instead of the current not-published note.
- Make the **Sell** tab real: wool ticket (grade, kg, fees, net), lamb ticket (head, weight, outlet) and cull ticket, each with the same gate, and a compare strip of outlets.
- Add an **in-dialog receipt** to shear, drench and sale: ewes shorn, kg of wool, lot created, withdrawal days, cash line, with "Do another" or "View the lot".
- Empty state: "No flock yet. The Shop sells ewes, a ram and a guardian dog; a fenced paddock is the first home."
- Progressive disclosure: card summary always; tabs and dialogs one layer down; raw forms stay in Manual.

## Data and server needs

- Project the flock's care due list and enabling action from `readiness.herdCare` (`herd-plan.ts:99`) onto the Sheep card.
- Add a wool-lot link to the wool readout (lotId, kg, grade, clip day) rather than grade and age alone.
- Project the last FEC and resistance per herd into the same slice as the drench action so the preview can show them (`herd-work.ts:29`, `protocol.ts:3861`).
- Project the guardian dog assignment per flock, not only the dog's own protection fields.
- Expose paddock rest, residual and density on the herd's grazing slice, or link the herd to its paddock id so the client stops saying it is unavailable (`animals-desk.tsx:1705`).
- Keep the wool lot as an inventory entity with its own lot type so the Sell tab can ticket it without re-classifying it as livestock.

## Accessibility

- Full keyboard path: map → Sheep card → tabs → dialog → confirm; focus trapped and restored (`action-dialog.tsx:217`).
- No colour-only status: withdrawal, heat, worm burden and predator risk each carry an icon and a word.
- Units everywhere: "96 ewes", "384 kg wool", "micron", "FEC 640 epg", "cm pasture", "days rest".
- The pasture cover chart and FEC history have text summaries and table toggles.
- Reduced motion removes the shearing and count-up animations; the numbers are final.
- 8th-grade copy; FEC, resistance, micron, residual, AU/ha and guardian dog explained on first use.
- At 360 px the Flock tabs stay one column, mob cards stack and the pasture map has a list view; tab and dialog controls are 44 px targets and each tab is axe-clean (no serious/critical violations), with the withdrawal chip's accessible name reading the same words as its visible label.

## Player mental model and learnability

- **Prerequisites:** sheep eat pasture; wool grows and is cut once a year; worms and feet need care; a dog can guard; pasture needs rest.
- **Likely misconception:** a drench always works and shearing can be repeated for more wool. The Health tab must show resistance rising with each drench, and the Wool tab the annual clip gate.
- **First success:** shearing the first mob and selling the first wool lot.
- **Teaching order:** buy → pasture → chores → trim → FEC and drench → shear → lambing → predation and rotation.
- **Safe practice:** practice mode with a small flock; a drench can be previewed; a sale can be cancelled; a pasture move is reversible.

## Usability risks

- **Drenching without a FEC is read as harmless** - prevention: the drench dialog shows the egg count, resistance cost and withdrawal; recovery: the Health tab shows resistance over time.
- **A second shear is expected to pay** - prevention: the Wool tab shows the annual gate and last clip; recovery: the disabled button names the reason and the next date.
- **Trust risk: the wool lot weight looks settled before sale** - prevention: the lot card marks weight as measured but price as an estimate; recovery: the sale ticket shows the settled grade and net.
- **A missing FEC result is read as zero eggs** - prevention: "no egg count recorded - the resistance cost is unmeasured", never a 0 epg figure; recovery: the Health tab offers the FEC test first.

## Emotional experience and pacing

- **Before:** quiet affection for a flock and a dog, and the satisfaction of a clean paddock.
- **During:** a steady chore rhythm with small spikes - a worm count, a predator sighting, a lambing.
- **After:** pride in a fleece and a lamb crop; a pang when a ewe is culled.
- **Peak and ending:** the first shearing and wool sale is the peak; the season recap is the ending - fleece, lamb crop and cost. Remove tedium: a chore that teaches nothing should be assignable.

## Juice and feedback moments

- **Shearing** (level 3): the fleece peels off and the wool-lot card settles on kg and grade; reduced motion: final numbers; sound: a soft shear buzz, opt-in.
- **Lamb born** (level 3): the lamb card appears with weight and a colostrum timer; reduced motion: static card; sound: a warm bleat, opt-in.
- **Wool sale** (level 2): the ticket lines fill and the net counts to the settled value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Predator warning** (level 2): a calm amber card with the paddock and the control action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the flock be one mob or many, and when does individual detail become worth the clicks?
- How much of the shearing shed should be a mini-session versus a single work order?
- Do guardian dogs need to be characters, or are they a control with a condition bar?
- How harsh should worm resistance be - a slow lesson or a sudden flock crash?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Shearing shows the annual gate and creates one wool lot with a grade.
- [ ] A drench shows the FEC evidence, the withdrawal and the resistance cost.
- [ ] Pasture shows rest days, residual height and stocking density before grazing.
- [ ] A predator control shows permits, decay and the paddock it protects.
- [ ] A guardian dog is assigned to a specific mob and that assignment is visible.
- [ ] A copper-bearing mineral is flagged as unsafe for sheep before it is fed.
- [ ] Every sale outlet applies the same withdrawal, standstill and movement gate.
- [ ] No raw tool name, JSON or lot/animal id appears on a player surface; mob, paddock and dog pickers show human names with head counts.
- [ ] Every quantity (head, mL, cm, days) is bounded, unit-labelled and defaulted; an absent FEC or heat-relief reading reads "not measured", never zero.
- [ ] The drench and sale dialogs show current state (resistance meter, withdrawal days, gate) next to the choice and the full deal before commitment.
- [ ] Each action ends in an in-dialog receipt, and the Flock screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: the annual shearing gate refusing a second clip, and the drench dialog showing FEC evidence, withdrawal and resistance cost.

## Core dependencies (out of scope)

- Species lifecycle baselines, wool yield, FEC and resistance, pasture growth and predation are engine models; the UI displays their outputs.
- Wool, lamb and cull prices and processor rules are catalog/engine truth.
- Chore intervals, procedure skill and the annual shearing gate are engine rules; the UI surfaces the state and the reason.
- If the engine cannot confirm heat relief after shearing, the card says "not measured" rather than claiming relief.
