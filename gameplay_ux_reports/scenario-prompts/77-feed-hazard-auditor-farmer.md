# Feed hazard screening - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk shows each lot's moisture, wet-holding clock, heating and sample-grade flags with a lot passport (`storage-desk.tsx:181`, `:250-330`, `:749-753`), the herd page shows the ration, its missing components and the abrupt-switch clock (`animals-desk.tsx:464-563`), but there is no active-lot assay card before feeding, no hazard refusal, no feed-safety verb, and the mycotoxin index is printed as a bare number with no scale.

## What the prompt asks for

- **See the feed before it is fed:** active lot, ration components, reserve quality, moisture, wet-holding clock, mycotoxin index and spoilage warnings.
- **Trigger hazards honestly:** dangerous ingredients, abrupt switches, species cross-use and copper mismatch produce specific outcomes, never silent acceptance.
- **See the cuts:** feed-time hazard penalties and the Night downgrade reaching health, dairy dumps and named notices through persisted state.
- **Watch condition and mortality:** the effect persists and is visible before irreversible head loss.
- **Recover for real:** pick a safe lot, mix a TMR, dry or aerate grain - and know whether a true lot quarantine exists rather than treating a notice as one.
- **Follow the mycotoxin path:** wet holding, silo heating, spoilage, sample-grade suspicion, stored-quality aging, feed versus sale quality - driven by weather and storage state, not labels.
- **Judge the year:** avoided health and mortality losses against mitigation and disposal costs, with technical support separate from economic viability.
- Screens: Feed-safety board, active-lot card, hazard refusal card, health board, storage risk panel, recovery drawer, season summary, empty state.
- Feed kg is bounded by the lot and ration, unit-labelled and defaulted, with lot remaining and cost beside it.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Active-lot readout (moisture, wet days, risk) | partial | partial | partial | Storage passport `storage-desk.tsx:181`; moisture/wet holding `:250-315`; heating badge `:749-753`; lot fields `protocol.ts:1474-1514` |
| Mycotoxin index with scale and band | partial | partial | partial | Raw index `lot-quality.ts:501-503`; sample-grade flag `storage-desk.tsx:818`, `:845`, `:873`; threshold engine-only `drying.ts:1240` |
| Species fit per lot | no | no | no | No species field on `StorageLotView` (`protocol.ts:1474-1514`); feed species rule is engine-side |
| Feed sheet with assay preview | partial | partial | partial | `feed` catalog verb `action-catalog.ts:388-396`; inventory lot picker `entity-options.ts:341-371`; no assay preview and no summary case (`action-summary.ts:470-484`) |
| Hazard refusal card and "nothing was fed" | no | no | no | Feed-safety assay exists engine-side (`livestock-depth.ts:467-497`); no refusal surface |
| Ration components and switch clock | yes | partial | partial | `RationCard` `animals-desk.tsx:464-563`; switch warning `:541-556` |
| Health board with dumps and notices | partial | partial | partial | Health tab `animals-desk.tsx:1972-1980`; dump share `herd-plan.ts:1877-1888`; milking panel `animals-desk.tsx:1032-1155` |
| Storage risk with mitigation and cost | partial | partial | partial | Structure risk badges `storage-desk.tsx:100-145`; dry-grain verb `action-catalog.ts:831-836`; no aerate verb, no cost preview |
| TMR mix | no | partial | partial | `mix_tmr` is only a field-group alias (`action-fields.ts:1334`); the ration card mentions a TMR (`animals-desk.tsx:492-495`) but offers no action |
| Quarantine versus notice | no | no | no | `isLotQuarantined` engine (`livestock-depth.ts:499-501`); `manage_feed_safety` is unreachable (`action-catalog.ts:2664-2700`) |
| Caller mold label versus assay | no | no | no | `moldRisk` is a raw feed argument (`livestock.ts:97`); the form shows it as an ordinary field |
| Bounded kg, lot remaining, cost | partial | partial | partial | `quantityKg` from the schema; no lot remainder or cost line in the summary (`action-summary.ts:470-484`) |
| In-dialog receipt | partial | yes | n/a | Shared receipt with money lines `action-dialog.tsx:883-981` |
| Empty state with next step | partial | n/a | n/a | Generic "No herds on the farm yet." (`animals-desk.tsx:2950-2952`) |
| First-use explanations | partial | partial | n/a | `mycotoxin`, `wet-holding`, `tmr` in glossary (`glossary.ts:158-163`, `:223-229`, `:580-586`); no assay or feed-hold entry |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- **No active-lot assay card.** `feedSafetyAssay` is the assay of record (`livestock-depth.ts:467-497`) and the sale gate already reads it (`livestock-sale-gate.ts:174-177`), but the dashboard never shows it; the storage passport shows moisture and a raw mycotoxin index instead (`lot-quality.ts:501-503`).
- **The feed form cannot warn.** The `feed` verb exists (`action-catalog.ts:388-396`) with the lot picker (`entity-options.ts:341-371`), but the preview summary has no feed case (`action-summary.ts:470-484`), so no assay, species fit, cost or health consequence appears before Confirm.
- **Feed-safety actions are unreachable.** `manage_feed_safety` (sample, hold, release, dispose, replace) lives inside `manage_livestock`, which the catalog already covers (`action-catalog.ts:2664-2700`), so no Guided or specialist entry exposes it.
- **No refusal surface.** A refused feed returns an engine code to the generic outcome banner; there is no card that says what was assayed, why it was refused, and "nothing was fed".
- **Mycotoxin is a bare number.** The passport prints the index with a warning tone (`lot-quality.ts:501-503`) and the sample-grade flag, but not the 0-100 scale or the sample threshold (`drying.ts:1240`).
- **Species cross-use is not prevented in the UI.** The lot picker does not filter by species because the lot projection carries none (`protocol.ts:1474-1514`).
- **A caller label is not reconciled.** `moldRisk` is an ordinary form field (`livestock.ts:97`); nothing shows "your label: low - assay: high - assay used".
- **A notice can be mistaken for a hold.** No screen distinguishes a warning from `isLotQuarantined` (`livestock-depth.ts:499-501`), and no hold action is reachable.
- **TMR and aeration are missing verbs.** Only `manage_storage action=dry_batch` is catalogued (`action-catalog.ts:831-836`); `aerate` and `mix_tmr` are tool-only.
- **No first-night notice.** Health and mortality deltas land in the generic receipt, not on a health board line with the lot and the cause.
- **No season accounting.** The recap has no avoided-loss, mitigation or disposal lines (`season-recap.tsx:51-120`).

## Proposed UX

- **Feed-safety board on the Animals desk, one active-lot card:** crop and lot, moisture with its dry target, "wet 3 of 5 days", mold-risk badge, mycotoxin band with scale, species fit ("Safe for cattle; not for sheep"), and one primary "Feed this lot" verb. A second line links the storage panel.
- **Feed sheet:** lot rows with crop, moisture, species fit and an assay chip; a mismatched row is disabled with "Sheep cannot take this cattle lot" inline; kg field bounded 1..lot remaining, default the ration need, with remaining kg and cost beside it.
- **Assay preview above Confirm:** "Assay: suspect - moisture 16% - mycotoxin 42 of 100 (watch)"; if a caller label was supplied, "your label: low; assay: suspect - assay used".
- **Hazard refusal card:** hazard name, assay values, why it was refused, the enabling tools (dry, aerate, mix TMR, pick another lot), and "Nothing was fed - the herd is unchanged" as the first reassurance.
- **Health board first-night line:** "Day 205: lot L-12 fed - condition -3, dairy dump 8% - notice: mycotoxin suspicion"; the cause names the lot.
- **Storage risk panel:** each lot with moisture, temperature, heating band, spoilage share and actions with cost ("Dry: $120, 6 hours", "Aerate: $40").
- **Recovery drawer:** safe lots, TMR mix, and storage actions, each with its projected result; the lot under hold is separated and labelled "held by the engine".
- **Primary flow:** Animals -> Feed-safety board -> read assay -> feed or refuse -> refusal or first-night notice -> recover -> season summary.

## Data and server needs

- Project `feedSafetyAssay` and `isLotQuarantined` per stored lot into `StorageLotView` (`protocol.ts:1474-1514`), beside the existing moisture and mycotoxin fields.
- Project the mycotoxin scale and sample threshold (`drying.ts:1240`) so the band is engine-labelled, not a client guess.
- Add a species-fit field per lot from the ration rule so the picker can filter and explain.
- Add catalog verbs over `manage_livestock action=manage_feed_safety` and `manage_storage action=aerate`, with curated fields.
- Add an `action-summary` case for `feed` that repeats lot, kg, assay, species fit, cost and the health effect of feeding anyway.
- Project the hazard lot alert (F4) so a risky lot appears in the inbox rather than only inside a form.
- Fix the exported `manage_livestock` schema and description to include the feed-safety action (F3) so the UI is not inventing a verb.
- Keep the hazard draw and mortality roll out of the UI; show only the settled first-night deltas.

## Accessibility

- Keyboard: board -> lot row -> feed sheet -> kg -> Review -> Confirm -> receipt, with focus trapped and returned (`action-dialog.tsx:215-228`).
- Mold, heating and species fit each carry an icon and a word; the mycotoxin index's accessible name includes its scale and band.
- Units always: kg, %, days, index of 100 and cents with tabular figures.
- Assay values are text with the safe band stated, never colour alone.
- At 360 px the sheet and storage panel stack in one column with 44 px lot rows, steppers and mitigation buttons.
- Reduced motion removes gauge pulses; the numbers remain. Sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** feed can be spoiled or contaminated; animals get sick from bad feed; a stored lot ages.
- **Likely misconception:** "If it smells fine and the animals eat it, it is safe." Mold, mycotoxins and wet-holding time are invisible to the senses, so the card must lead with assay values, not appearance.
- **First success:** refusing one bad lot and feeding a good one with no health loss.
- **Teaching order:** the assay, then a refusal, then a safe feed, then a first-night notice, then storage mitigation, then the mycotoxin path.
- **Safe practice:** practice herd; inspection is free; a feed is previewed; nothing is fed without seeing the assay.

## Usability risks

- **A moldy lot is fed because it looks dry** - prevention: the assay and mold badge are on the card before the feed; recovery: the hazard card explains the penalty and the recovery.
- **A caller label is trusted over the assay** - prevention: "your label: low; assay: high - assay used"; recovery: the journal records the assay.
- **A warning notice is treated as a quarantine** - prevention: the notice card says "warning only - no hold" when no hold exists; recovery: the real mitigation actions.
- **Trust risk: the mycotoxin index has no scale** - prevention: always show the band, scale and source; recovery: the storage panel history.
- **A missing assay value reads as zero** - prevention: an unpublished assay shows "not published", never 0; recovery: the storage panel history shows the last known sample.
- **A refused lot is disabled with no visible reason** - prevention: the lot row names the reason on its face; recovery: the recovery drawer offers the safe alternative.

## Emotional experience and pacing

- **Before:** cautious attention at the bunk.
- **During:** a sharp, satisfying refusal, or a careful reformulation.
- **After:** relief when the herd stays healthy; responsibility when a dump happens.
- **Peak and ending:** the first clean refusal-and-replace cycle is the peak; the season's avoided-loss summary is the ending. Remove the feeling of luck: every outcome traces to the assay and the choice.

## Juice and feedback moments

- **Hazard refused** (level 2): the feed sheet closes with a firm "nothing fed" stamp and the reason; reduced motion: static stamp; sound: one low, decisive tone, opt-in.
- **Safe feed accepted** (level 1): the lot row ticks and the bunk fills; reduced motion: static; sound: none.
- **Storage mitigated** (level 2): the heating-risk bar drops to its new band; reduced motion: final bar; sound: none.
- **First-night notice** (level 2): a calm amber notice on the health board; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the mycotoxin index be a single number, a band, or a lab-style report?
- How should a student learn that a warning is not a hold without a wall of text?
- Is the recovery drawer better as a menu of actions or a guided "make this lot safe" flow?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The active-lot assay is visible before any feed is confirmed.
- [ ] A risky lot is refused with a named hazard, assay values, unchanged state and enabling tools.
- [ ] A caller mold label can never erase an assay-derived hazard.
- [ ] A first-night health and mortality effect is observable before head loss.
- [ ] The UI never calls a notice a quarantine unless a real hold exists, and offers the real recovery actions.
- [ ] Storage risk is driven by persisted lot state, and the same truth governs feed and sale quality.
- [ ] The season summary separates avoided losses from mitigation costs and from technical support.
- [ ] No raw tool name, JSON or lot id appears on the feed sheet; lots are chosen from labelled rows with crop and species fit.
- [ ] Feed kg is bounded by the lot and ration, unit-labelled and defaulted, with the lot remaining and the cost beside it.
- [ ] A missing assay value reads "not published", never 0, and the mycotoxin index always shows its scale and band.
- [ ] The review shows lot, kg, assay, cost and the health effect before commitment; a refusal ends with "nothing was fed" and a feed ends with a first-night receipt.
- [ ] At 360 px the sheet has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the active-lot card.

## Core dependencies (out of scope)

- Feed-safety assays, hazard detection on the Night pass, health factors, condition drift, mortality, storage aging, mycotoxin risk and sale-side spoilage are engine-owned (`livestock-depth.ts`, `drying.ts`, `livestock-sale-gate.ts`); the UI displays their results.
- The exported `manage_livestock` schema missing a feed-safety action and the tool description omitting `manage_feed_safety` (F3), and the hazard lot having no alert projection (F4), are engine gaps; the UI must not invent an action or an alert to cover them.
