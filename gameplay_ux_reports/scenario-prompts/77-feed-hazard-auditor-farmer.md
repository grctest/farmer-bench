# Feed-hazard auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on the read side, weak on the action side. The Storage desk publishes a lot passport with moisture, holding temperature, grade, wet-holding hours/limit, silo-heating risk and drying/aeration guidance (`src/_astro/src/components/game/storage-desk.tsx:238-345`), and `lot-quality.ts:39-174` itemizes mycotoxin risk index, wet-holding hours, moisture discount, dockage and grade discounts with plain reasons. `language.ts:326`, `:332-333` and `:993` give honest hazard/refusal copy. The engine has a feed-safety action inside `manage_livestock` (`src/farmbench/tools/livestock/livestock.ts:97`) and a followup projection (`registry-livestock.ts:741-742`). Missing: no feed-safety verb in the curated catalog (F3), no active-lot assay card with a refusal that says "nothing was fed", no TMR mixer screen, no lot quarantine truth state (the prompt notes a notice is not a hold), and no hazard refusal receipt. The feed action is generic (`action-catalog.ts:392-396`) with no assay preview.

## What the prompt asks for

- **See the feed:** active lot, ration components, reserve quality, moisture, wet-holding clock, mycotoxin index and spoilage warnings.
- **Trigger hazards honestly:** dangerous ingredients, abrupt switches, cross-use and copper mismatch produce specific outcomes, not silent acceptance.
- **See the cuts:** feed-time penalties and Night downgrade reaching health, dairy dumps and named notices through persisted state.
- **Condition and mortality:** effect persists across ticks and is visible before irreversible head loss.
- **Recover for real:** safe lot, TMR mix, dry/aerate - and know whether a true quarantine/hold exists rather than treating a notice as one.
- **Mycotoxin path:** wet holding, silo heating, spoilage, sample-grade suspicion and stored-quality aging driven by state, not labels.
- **Judge the year:** avoided health/mortality losses vs mitigation/disposal costs, technical support separate from economic viability.
- **Refusal receipt:** hazard name, assay values, why refused, enabling tools and "nothing was fed" reassurance.
- **Honest caller label:** a caller-supplied mold label shown as ignored when the assay overrides it.
- **Bounded kg:** 1 to lot remaining, default ration need, unit, lot left and cost beside it.
- **No invented values:** missing assay reads "not published", never 0; mycotoxin index always shows scale and band.
- **Accessibility:** keyboard, no colour-only risk, assay as text with safe band, 360 px sheet, axe-clean.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stored-lot quality facts (moisture, wet hours, mycotoxin, grade) | yes | yes | partial | `lot-quality.ts:39-174`; `storage-desk.tsx:180-206`, `:251-320` |
| Mycotoxin index with scale and band | partial | partial | no | `lot-quality.ts:151-157` shows index and danger/warning tone; no explicit scale text |
| Storage heating/spoilage guidance | yes | partial | no | `storage-desk.tsx:293-345` with drying/aeration guidance |
| Feed verb over `manage_livestock` | yes | yes | no | `action-catalog.ts:392-396` generic `feed` |
| Feed-safety action in engine | no | yes | partial | `livestock.ts:97`, `registry-livestock.ts:571-572`, `:741-742` |
| Guided feed-safety / assay verb | no | no | no | F3: no feed-safety action in exported schema/catalog |
| Active-lot assay card with refusal + "nothing fed" | no | no | no | No such card; `language.ts:993` is post-refusal copy |
| Caller mold label ignored shown | no | partial | no | No surface contrasts caller label with assay |
| TMR mixer / reformulation | no | partial | no | `mix_tmr` exists in engine only, no guided verb |
| Dry / aerate actions | yes | yes | no | `action-catalog.ts:834-838` (`dry-grain`), `storage-desk.tsx:293-345` guidance |
| Lot quarantine vs notice honesty | no | no | no | No hold state published; no "warning only" line |
| Health/dump/notice board | partial | partial | no | `animals-desk.tsx` health lines; `dairy-plan.ts:69-80` dump share |
| In-dialog feed/refusal receipt | no | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043-1112`) |
| Missing assay "not published" | partial | partial | no | Pattern in `dairy-plan.ts:434-441`, not applied to assay |
| Keyboard/360 px dialog foundation | yes | yes | partial | Focus trap `action-dialog.tsx:166`, bottom sheet `:307-316` |

## Gaps

- **No active-lot assay card.** `storage-desk.tsx` shows stored-lot quality, but nothing puts an assay in front of the player before a feed is confirmed; the generic `feed` verb (`action-catalog.ts:392-396`) has no assay preview.
- **No guided feed-safety action (F3).** The engine's `manage_feed_safety` (`livestock.ts:97`, `registry-livestock.ts:571-572`) is absent from the exported schema and tool description; the UI must not invent an action to cover it.
- **No hazard refusal with "nothing was fed".** `language.ts:326`, `:332-333`, `:993` are post-refusal messages; no sheet restates assay values and a "nothing fed" stamp.
- **Caller label never contrasted with assay.** No surface shows "your label: low; assay: high - assay used".
- **No TMR mixer or recovery drawer.** `mix_tmr` is engine-only; no guided reformulation screen.
- **No quarantine truth.** F4: the hazard lot has no alert projection; nothing says "warning only - no hold" or offers a real hold.
- **Mycotoxin scale not explicit.** `lot-quality.ts:151-157` shows the index and a tone but no stated scale/safe band text; the prompt requires the index's accessible name to include its scale.
- **No feed receipt.** `ReceiptStage` (`action-dialog.tsx:1043-1112`) would show tool calls, not assay values and a first-night notice.
- **No season avoided-loss summary.** `season-recap.ts:210-213` has NAV/herd value only.

## Proposed UX

Reuse the Storage desk (`office-dialog.tsx:286`), the Animals desk (`office-dialog.tsx:269`), `lot-quality.ts:39-174`, `storage-desk.tsx:238-345`, the action dialog/receipt (`action-dialog.tsx:1043-1112`) and the alias layer (`entity-options.ts:159-169`); add no new desk.

- **Feed-safety board** on the Animals desk: active-lot card with lot id/name, crop, moisture and dry target, days in wet holding, mold-risk badge, mycotoxin index with scale and band, species fit and a Feed button. Source from the engine assay via a published projection; if F3 means no action is exposed, show the assay read and state that feeding is only available in Manual, rather than inventing a verb.
- **Lot picker:** stored lots with crop, moisture and species fit per row; a species mismatch or hazard is disabled with its reason on the face (`entity-options.ts:159-169` has no lot alias yet).
- **Feed sheet:** bounded kg field (1 to lot remaining, default ration need), unit "kg", lot left and cost beside it; show the assay, caller label vs assay note, and the health effect of feeding anyway.
- **Hazard refusal card:** hazard name, assay values, why refused, enabling tools and a firm "nothing was fed" reassurance; a caller-supplied mold label is shown as ignored when the assay overrides it.
- **Health board:** condition trend, any dairy dumps (`dairy-plan.ts:69-80`), named notices and the first-night effect; a notice card says "warning only - no hold" when no hold exists.
- **Storage risk panel** (already partly in `storage-desk.tsx:238-345`): each lot with moisture, temperature, heating risk, spoilage share and mitigation actions with cost.
- **Recovery drawer:** safe lots, a TMR mixer and storage actions, each with a projected result; dry/aerate reuse `action-catalog.ts:834-838`.
- **Review stage:** lot, kg, assay, species fit, cost and the health effect on one screen; Back keeps lot and amount.
- **Receipt:** seal, lot, kg, assay values, hazard name and "nothing was fed" when refused, or a first-night notice when fed; dismissed by the player.
- **Season summary:** avoided health/mortality losses vs mitigation/disposal costs and technical support; extend `season-recap.ts:210-213`.
- **Empty state:** "No feed in the bunk. Select a stored lot to feed - the card will show its assay first."

## Data and server needs

- Publish an assay projection per lot: moisture, wet-holding hours/limit, mold risk, mycotoxin index with scale and safe band, species fit, sample grade and a `sampledAt` timestamp; a missing value stays absent so the card says "not published" (pattern in `dairy-plan.ts:434-441`).
- Publish the feed-time hazard outcome and first-night notice with a cause, and the persisted state change (condition, mortality, dump share) for the health board.
- Publish a real hold/quarantine state if one exists, and an explicit "warning only" if not (F4); the UI must not invent a hold.
- Publish a caller-label vs assay comparison so the UI can show when a caller label was ignored.
- Add a lot alias in `entity-options.ts:159-169` and extend `PreviewResult.details` with lot, kg, assay, cost and health effect; `preview-details.ts:4-8` caps keys/depth and strips `seed`.
- Keep feed-safety assays, Night hazard detection, health factors, condition drift, mortality, storage aging, mycotoxin risk and sale-side spoilage engine-owned (`src/farmbench/engine/food-safety.ts`, `src/farmbench/engine/livestock-ration.ts`).
- F3 (schema/tool description omits feed safety) and F4 (no hazard-lot alert projection) are engine gaps; the UI must not invent an action or an alert.
- Redaction: no seed/model/operator token in previews (`preview-details.ts:8`, `:30`).

## Accessibility

- Keyboard: board -> lot -> feed sheet -> confirm; storage panel focus trapped (`action-dialog.tsx:166`), dirty Escape (`:262-271`), field focus on the step (`:282-285`).
- No colour-only risk: mold, heating and species fit carry an icon and a word; tones in `lot-quality.ts:151-157` are secondary.
- Units: kg, %, days, ppb-style index with its scale, cents in tabular figures.
- Assay values are text with the safe band stated; the mycotoxin index's accessible name includes scale and band.
- Reduced motion removes gauge pulses; sound is opt-in (`juice.ts:5-15`).
- 8th-grade copy; mycotoxin, wet holding, assay and TMR explained on first use.
- At 360 px feed sheet and storage panel stack with no horizontal overflow and 44 px lot/kg/mitigation targets.
- Axe serious/critical clean with the feed sheet open.

## Player mental model and learnability

- **Prerequisites:** feed can be spoiled or contaminated; animals get sick from bad feed; a stored lot ages.
- **Likely misconception:** "If it smells fine and the animals eat it, it is safe." Mold risk, mycotoxins and wet-holding time are invisible. The active-lot card leads with assay values, and the first refusal is explained with the reason.
- **First success:** refusing one bad lot and feeding a good one with no health loss.
- **Teaching order:** assay -> a refusal -> a safe feed -> a first-night notice -> storage mitigation -> the mycotoxin path.
- **Safe practice:** practice herd; inspection is free; a feed is previewed; nothing is fed without seeing the assay.

## Usability risks

- **Moldy lot fed because it looks dry** - prevention: assay and mold badge on the card before feed; recovery: hazard card explains penalty and recovery.
- **Caller label trusted over assay** - prevention: show "your label: low; assay: high - assay used"; recovery: journal records the assay.
- **Warning treated as a quarantine** - prevention: notice card says "warning only - no hold" when no hold exists (F4); recovery: real mitigation actions.
- **Trust risk: mycotoxin index has no scale** - prevention: always show band, scale and source; recovery: storage panel history.
- **Missing assay reads as zero** - prevention: "not published", never 0; recovery: storage history shows last known sample.
- **Refused lot disabled with no reason** - prevention: lot row names species mismatch/hazard on its face; recovery: recovery drawer offers a safe alternative.

## Emotional experience and pacing

- **Before:** cautious attention at the bunk.
- **During:** a sharp, satisfying refusal, or a careful reformulation; decision surface at level 1 (`juice.ts:11-15`).
- **After:** relief when the herd stays healthy; responsibility when a dump happens.
- **Peak and ending:** the first clean refusal-and-replace cycle is the peak; the season's avoided-loss summary is the ending. Remove luck: every outcome traces to the assay and the choice.

## Juice and feedback moments

- **Hazard refused** (level 2): feed sheet closes with a firm "nothing fed" stamp and the reason; reduced motion: static stamp; sound: one low decisive tone, opt-in.
- **Safe feed accepted** (level 1): lot row ticks and bunk fills; reduced motion: static; sound: none.
- **Storage mitigated** (level 2): heating-risk bar drops to its new band; reduced motion: final bar; sound: none.
- **First-night notice** (level 2): calm amber notice on the health board; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the mycotoxin index be a single number, a band or a lab-style report?
- How should a student learn that a warning is not a hold without a wall of text?
- Is the recovery drawer a menu of actions or a guided "make this lot safe" flow?

## Acceptance criteria

- [ ] A student can inspect and refuse a feed lot without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result appears in the journal/inbox and can be inspected.
- [ ] The active-lot assay is visible before any feed is confirmed.
- [ ] A risky lot is refused with a named hazard, assay values, unchanged state and enabling tools.
- [ ] A caller mold label can never erase an assay-derived hazard.
- [ ] A first-night health/mortality effect is observable before head loss.
- [ ] The UI never calls a notice a quarantine unless a real hold exists (F4).
- [ ] Storage risk is driven by persisted state and the same truth governs feed and sale quality.
- [ ] The season summary separates avoided losses, mitigation costs and technical support.
- [ ] No raw tool name, JSON or lot id appears on the feed sheet; lots are labelled rows.
- [ ] Feed kg is bounded, unit-labelled and defaulted, with lot remaining and cost beside it.
- [ ] A missing assay reads "not published", never 0, and the index shows its scale and band.
- [ ] The review shows lot, kg, assay, cost and health effect; a refusal ends with "nothing was fed".
- [ ] At 360 px the sheet has no horizontal overflow and 44 px targets; Escape restores focus; axe clean.

## Core dependencies (out of scope)

- Feed-safety assays, Night hazard detection, health factors, condition drift, mortality, storage aging, mycotoxin risk and sale-side spoilage are engine-owned (`src/farmbench/engine/food-safety.ts`, `src/farmbench/engine/livestock-ration.ts`); the UI displays their results.
- The exported `manage_livestock` schema missing a feed-safety action and the tool description omitting `manage_feed_safety` (F3), and the hazard lot having no alert projection (F4), are engine gaps; the UI must not invent an action or an alert. No engine, scoring or catalog change is proposed.
