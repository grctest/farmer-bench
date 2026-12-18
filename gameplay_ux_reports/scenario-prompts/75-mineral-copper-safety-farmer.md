# Mineral-and-copper-safety - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/75-mineral-copper-safety-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with an unusually honest read surface. The Animals desk already shows a "Mineral safety" panel built from `mineralReadout`: copper band, copper dose, deficiency flags, mineral inventory kg, a withdrawal clock with cause, and a plain statement "Read-only engine projection: the copper limit, withdrawal and sale gate are settled by the engine; no mineral lot is consumed here" (`src/_astro/src/components/game/animals-desk.tsx:806-957`, `:1258-1325`). Two guided verbs exist — "Run a herd diagnostic" and "Assess copper risk" (`src/_astro/src/game/action-catalog.ts:524-538`) — and `assess_mineral_status` exists in the engine (`src/farmbench/tools/registry/w3-read-tools.ts:494-496`). Missing: a dose sheet with a species-filtered lot picker and bounded kg field, a read-only copper-risk *confirmation* step, a Night result line naming which flags cleared, a lot-balance "not published" state, and any disclosure of the 100-head attribution cap (MN-01). There is no mineral-dosing verb in the curated catalog at all — only generic `manage_livestock action=minerals` in the all-tools index.

## What the prompt asks for

- **Mineral picture:** inventory, daily need, days of cover, deficiency flags, condition trend and copper band without implying a diagnosis.
- **Balance honestly:** dose mineral-mix/sheep-mineral from a real lot in kg, debit it, clear truly corrected flags and show the Night consume.
- **Evidence honest:** flags come from persisted state; a player cannot invent a flag that creates a health/economic effect.
- **Respect copper:** assess read-only, then commit; toxic dose books head loss, vet cost, stamps or group treatment and a 28-day withdrawal.
- **Withdrawal:** blocks every live-animal and product outlet with a release day visible.
- **Hazard interplay:** mycotoxin, abrupt switches, cross-use and copper mismatch reach condition/mortality without bypassing safeguards.
- **Judge cost:** purchases, inventory, vet, condition and survival, and terminal NAV through a second cycle.
- **Deal on one screen:** lot, kg, cost, flags expected to clear, copper band and possible withdrawal; Back keeps the selection.
- **Receipt:** seal, lot, kg, cost, flags cleared/still low, copper outcome and withdrawal end day.
- **No invented values:** missing lot balance reads "balance not published", never 0 kg; the attribution cap is disclosed with its sale-gate consequence (MN-01).
- **Bounded kg:** min/step from the lot's unit, default the daily need, remaining kg and cost beside it.
- **Accessibility:** keyboard, no colour-only risk, kg/head/days/cents tabular, 360 px sheets, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mineral flags, inventory, copper band readout | yes | partial | partial | `animals-desk.tsx:806-957`, `:1258-1325` from `mineralReadout` (`herd-plan.ts`) |
| Read-only engine-projection disclosure | yes | partial | no | `animals-desk.tsx:956-957` says no lot is consumed here |
| Withdrawal chip with cause and release day | yes | partial | no | `animals-desk.tsx:910-926`, `TreatmentClock` at `herd-plan.ts:1693-1699` |
| "Assess copper risk" and herd diagnostic verbs | yes | yes | no | `action-catalog.ts:524-538` |
| `assess_mineral_status` tool exists | no | yes | partial | `w3-read-tools.ts:494-496`; no guided verb |
| Guided mineral-dose verb with lot/kg | no | partial | no | No `minerals` verb in `action-catalog.ts`; generic `manage_livestock action=minerals` in `livestock.ts:97` |
| Species-filtered lot picker | no | partial | no | No lot alias in `entity-options.ts:159-169` |
| Bounded kg field with default and cost | no | partial | no | `action-fields.ts:846-856` has no kg rule for minerals |
| Night result naming flags cleared | no | partial | partial | No result panel; engine owns the Night pass |
| Read-only copper confirm before commit | no | partial | no | `assess-copper` is a verb but no desk confirm restates withdrawal |
| Missing balance "not published" | partial | partial | no | Pattern in `dairy-plan.ts:434-441`, not applied to mineral lots |
| 100-head attribution cap disclosure (MN-01) | no | no | no | No `attributionCapped` state in the UI; prompt flags it as an engine gap |
| Season cost summary | no | no | no | `season-recap.ts:210-213` has NAV/herd value only |
| In-dialog receipt | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) |

## Gaps

- **No dose sheet.** The guided catalog has no mineral-dose verb; only the generic `manage_livestock action=minerals` (`src/farmbench/tools/livestock/livestock.ts:97`) exists in the all-tools index, with no lot/kg field hints.
- **No lot picker.** `entity-options.ts:159-169` has no lot or inventory-lot alias, so a player cannot choose a real lot with product, kg left and expiry from labelled rows.
- **No bounded kg field.** `action-fields.ts:846-856` defines generic `head` but no kg min/step/default driven by the lot, so "dose kg is bounded, unit-labelled and defaulted" is unmet.
- **No Night result line.** The desk says the limit/withdrawal are engine-settled (`animals-desk.tsx:956-957`) but never shows "iron cleared; selenium still low" with a timestamp.
- **Copper assess is not a confirm step.** `assess-copper` is a standalone verb (`action-catalog.ts:533-538`); no sheet restates a possible 28-day withdrawal before a toxic dose is committed.
- **Attribution cap invisible.** The prompt's MN-01 notes the gate has no `attributionCapped` field; the UI publishes no statement about individually stamped vs group-treated head above 100.
- **Missing balance reads as empty lot.** No "balance not published" state is applied to mineral lots, unlike the pattern in `dairy-plan.ts:434-441`.
- **No seasonal cost comparison.** `season-recap.ts:210-213` has no mineral purchase, vet or inventory-consumed lines.

## Proposed UX

Reuse the Animals desk (`office-dialog.tsx:269`), the existing Mineral safety panel (`animals-desk.tsx:806-957`), `mineralReadout`, the action dialog/receipt (`action-dialog.tsx:1043-1112`) and the alias layer (`entity-options.ts:159-169`); add no new desk.

- **Minerals card** (evolve the existing panel): flag list with source and age, inventory lots with product name and kg, daily need and cover days, copper band and a Dose button. Keep the read-only disclosure (`animals-desk.tsx:956-957`) unless a real dose action is wired.
- **Dose sheet:** lot picker filtered by species (add an inventory-lot alias), each row naming product, kg left and expiry; an incompatible lot is disabled with its reason. Bounded kg field (min/step from the lot's unit, default the daily need), remaining kg and cost beside it.
- **Copper card:** species and product selectors, dose, a risk band with the reason, and a confirm that restates the 28-day withdrawal if toxicity occurs. Assessment stays read-only until the player commits.
- **Withdrawal chip:** on the herd header and every sale ticket: days left, product, release date and a link to the health board, using the existing `TreatmentClock` pattern (`herd-plan.ts:1693-1699`).
- **Condition trend:** a sparkline with a text summary and the copper band marked on it.
- **Attribution note:** where the 100-head cap applies, state how many head are stamped individually and how many are group-treated, and how that affects sale blocks. Until the engine publishes `attributionCapped` (MN-01), say the cap in words and do not simulate a gate outcome.
- **Review stage:** lot, kg, cost, flags expected to clear, copper band and a possible withdrawal on one screen; Back keeps the selection.
- **Receipt:** seal, lot, kg, cost, flags cleared or still low, copper outcome and any withdrawal end day; dismissed by the player.
- **Season summary:** mineral purchases, inventory consumed, vet bills, condition and survival, terminal NAV; extend `season-recap.ts:210-213`.
- **Empty state:** "No mineral flags. The herd's flags appear here when the engine reports a deficiency."

## Data and server needs

- Publish mineral lots with product, species fit, kg balance, expiry and unit rule; a missing balance stays absent so the card can say "balance not published" (pattern in `dairy-plan.ts:434-441`).
- Publish daily need and cover days per herd, and deficiency flags with source and an engine timestamp; only the Night result may clear a flag.
- Publish a read-only copper risk band with its reason and a possible withdrawal length; keep `assess_mineral_status` and `assess_copper_risk` engine-owned (`w3-read-tools.ts:494-496`, `action-catalog.ts:533-538`).
- Publish an `attributionCapped` state (MN-01) with stamped/group-treated head counts when the engine has it; until then the UI states the cap in words and shows an honest unavailable state for the gate outcome.
- Extend `PreviewResult.details` with lot, kg, cost, flags-to-clear, copper band and possible withdrawal; `preview-details.ts:4-8` caps keys/depth and strips `seed`.
- Keep mineral balancing, deficiency validation, copper assessment and consequences, withdrawal days and sale-gate authority engine-owned (`src/farmbench/engine/livestock-husbandry.ts`); the UI displays outputs and never computes a deficiency it cannot read.
- Redaction: no seed/model/operator token in previews (`preview-details.ts:8`, `:30`); lot IDs name-first.

## Accessibility

- Keyboard: card -> lot picker -> quantity -> confirm; focus trapped (`action-dialog.tsx:166`), dirty Escape (`:262-271`), field focus on the step (`:282-285`).
- No colour-only risk: copper band and withdrawal carry an icon and a word; the panel's tone logic at `animals-desk.tsx:813-815` is not the only carrier.
- Units: kg, head, days, cents in tabular figures.
- The copper band is text first ("Caution: sheep dose of cattle mineral"), not a colour.
- Reduced motion removes gauge pulse; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; trace minerals, copper toxicity, withdrawal and attribution explained on first use.
- At 360 px dose sheet and copper card fit one column with 44 px lot rows/kg field/steppers, no horizontal overflow.
- Axe serious/critical clean; the copper band's accessible name states the band word, not only its colour.

## Player mental model and learnability

- **Prerequisites:** animals need small amounts of minerals; too much copper hurts sheep; a treated animal's products may need time before sale.
- **Likely misconception:** "More minerals is always better." Copper has a narrow safe band and sheep are far more sensitive than cattle. The copper card shows the band before the dose, and the first toxicity is explained, not just penalized.
- **First success:** clearing a deficiency flag with one honest dose.
- **Teaching order:** flags and lots -> a dose -> the Night result -> copper assessment -> a toxic outcome -> withdrawal.
- **Safe practice:** practice herd; copper assessment is read-only; a dose is previewed; the withdrawal is visible before any sale.

## Usability risks

- **Wrong-species dose** - prevention: lots filter by species and copper band appears before confirm; recovery: outcome card explains toxicity and withdrawal.
- **Flag assumed cleared when it is not** - prevention: only the Night result clears a flag, with a timestamp; recovery: flag history shows dose and result.
- **Withdrawal discovered at sale** - prevention: chip on header and every ticket; recovery: release date and blocked outlets.
- **Trust risk: attribution cap silently changes the gate (MN-01)** - prevention: when the cap applies, card says how many head are stamped vs group-treated and how that affects blocks; do not pretend an `attributionCapped` gate state exists before the engine does; recovery: honest unavailable state.
- **Missing lot balance reads as empty lot** - prevention: "balance not published", never 0 kg; recovery: inventory panel lists last known count.
- **Copper confirm disabled with no reason** - prevention: confirm names the failing input (unknown product, dose out of band); recovery: reason one line and dose field focused.

## Emotional experience and pacing

- **Before:** careful attention, like reading a chart.
- **During:** a precise, slightly tense dose decision, sharper at the copper card; decision surface at level 1 (`juice.ts:11-15`).
- **After:** quiet satisfaction at a cleared flag; real alarm and responsibility after toxicity.
- **Peak and ending:** the first fully balanced herd is the peak; the season cost summary is the ending. Remove random loss: every flag and death has a named cause.

## Juice and feedback moments

- **Flag cleared** (level 2): flag fades with "cleared on day N"; reduced motion: static text swap; sound: none.
- **Copper caution band** (level 1): band appears with reason as dose changes; reduced motion: static band; sound: none.
- **Toxicity booked** (level 2): outcome card settles on head lost, vet cost and withdrawal; reduced motion: static card; sound: one low tone, opt-in.
- **Withdrawal released** (level 3, earned): chip turns to "released" on the release day and sale re-enables; reduced motion: static; sound: one warm tone, opt-in.

## Open questions

- Should copper risk be a band, a number or a story warning?
- How should the attribution cap be explained so a student sees why group treatment blocks more than expected?
- Is a mineral deficiency best taught by a visual animal cue or a lab-style report?

## Acceptance criteria

- [ ] A student can assess and dose minerals without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] Deficiency flags show source/age and change only with an engine timestamp.
- [ ] A dose shows lot, kg and cost, and the Night result says which flags cleared.
- [ ] Copper risk is read-only before any dose, with the reason (`animals-desk.tsx:956-957`).
- [ ] A toxic dose shows head lost, vet cost and the 28-day withdrawal, blocking every outlet.
- [ ] A species/product mismatch is prevented or explained before commit.
- [ ] The 100-head attribution cap is stated where it applies, with its sale-gate consequence (MN-01).
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or product id appears on the sheet; lots are labelled rows.
- [ ] Dose kg is bounded by lot/species rule, unit-labelled and defaulted, with remaining kg and cost beside it.
- [ ] An incompatible lot is disabled with its reason; a missing balance reads "not published", never 0 kg.
- [ ] The review shows lot, kg, cost, flags, copper band and possible withdrawal before commitment, ending in an in-dialog receipt.
- [ ] At 360 px both cards have no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Mineral balancing, deficiency validation, copper assessment and consequences, withdrawal days and sale-gate authority are engine-owned (`src/farmbench/engine/livestock-husbandry.ts`); the UI displays their results.
- The gate not having an `attributionCapped` field (MN-01) is an engine gap; until it exists the UI states the cap in words and does not simulate a gate outcome. No engine, scoring or catalog change is proposed.
