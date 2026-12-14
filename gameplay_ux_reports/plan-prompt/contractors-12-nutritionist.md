# Nutritionist - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-12-nutritionist.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The nutrition consult can become a bounded, copper-gated ration change in the engine, but the dashboard shows no ration, FCR trend, mineral rows or copper gauge, so the copper-safety lesson is invisible before the player commits.

## What the prompt asks for

- Let the player consult a nutritionist ($120 fee, two-day reply, nutrition topic) for ration, FCR, phase-feed and mineral advice.
- Make copper safety a hard, visible check: no advice can create a toxic ration.
- Show the conflict of interest before a ration change, and make a second opinion an easy, legitimate move.
- Keep advice and ration changes separate, with feed inventory and cost impact visible.
- Preserve the specialist's standing and the pending-consult record.
- Provide a herd nutrition card, consult composer, conflict ribbon, ration preview and feed-inventory link.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See ration, FCR, phase, minerals, copper | partial | partial | partial | Herd feed tab and ration summary in `animals-desk.tsx:520`; condition gauge `animals-desk.tsx:355`; no copper gauge or FCR trend anywhere |
| Ask a nutritionist | partial | partial | partial | Generic specialist action `action-catalog.ts:1250`; consult records in `info-desk.tsx:33`; tool `registry/consultation.ts:39` |
| Apply advice as a real ration change | no | partial | partial | `apply_advice` is one action on the generic tool `registry/consultation.ts:242`; needs a hand-typed consultation id |
| Copper gate | no | no | no | Enforced in `applyNutritionistAdvice` `consultation.ts:864` via `assessCopperRisk`; no gauge or block card in `components/game/` |
| Conflict disclosure | no | no | no | `conflictOfInterest` persisted `consultation.ts:225`; never rendered |
| Second-opinion requirement | no | no | no | Applying conflicted advice is blocked until cleared `consultation.ts:813`; no UI explains or resolves it |
| Before/after feed cost preview | partial | partial | no | Generic preview stage `action-dialog.tsx:249`; no ration table or feed-inventory check |
| Feed inventory link | partial | partial | no | Storage lots in the storage desk; no feed card on the herd |
| Pending consult / due day / reply notice | partial | partial | partial | Records in `InfoDesk`; `CONSULT_REPLY_READY` notice `consultation.ts:683`; no tracker |
| Nutritionist standing | no | no | no | Readout exists `consultation.ts:1540`; `reputation` skipped by `records.ts:19` |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- `Guided Farm`: no herd nutrition card, no "Ask a nutritionist" verb, no ration preview and no feed link. The consult is a specialist line (`action-catalog.ts:1250`) and its record sits in `InfoDesk` beside sensors.
- The copper gate exists only as an engine error. `assessCopperRisk` is called at `consultation.ts:870`, and a failure returns `COPPER_RISK` with a band and note (`consultation.ts:877`); `language.ts:32` has no explanation for it, so a student sees a raw code after committing.
- The second-opinion requirement is a hard block (`consultation.ts:813`) that returns `SECOND_OPINION_REQUIRED` with an enabling tool string. Nothing on screen warns that a conflicted reply cannot be applied, and `resolve_second_opinion` (`registry/consultation.ts:279`) is buried in the same generic form.
- `apply_advice` needs a consultation id typed by hand because consultations are not in `entity-options.ts`; the record id must be hunted in `InfoDesk` or the inbox.
- No before/after ration table. The engine writes feed-lot components, mineral supplementation and a ration id (`consultation.ts:951`), but the player sees none of that as a comparison of cost, protein/energy or copper.
- The conflict ribbon and the "sells feed" disclosure are never shown, even though the conflict changes what can be applied.
- A low-confidence reply still "applies" as a no-op that marks `adviceApplied` (`consultation.ts:898`), which will look like a silent failure without copy.
- `AIScreen`: no "copper gate passed/blocked" decision line; the trace lists `manage_consultation` and `apply_advice` as tool names.

## Proposed UX

Add a **Herd nutrition** panel to the Animals desk with a nutritionist consult flow.

- **Nutrition card:** current ration (ingredients with kg and cost), FCR sparkline with a table alternative, growth phase, mineral rows, and a copper gauge with Safe / Caution / Toxic bands and the species limit in mg/kg.
- **Nutritionist panel:** "$120 · reply in 2 days · nutrition specialist", confidence meter, "May profit from feed sales" badge and budget chips ("2 of 24 · 1 of 6 with her").
- **Brief composer:** species and phase prefilled, current feed summary, a symptom checklist (low intake, FCR drift, coat/mineral signs) and a 12-character brief with a live counter and examples.
- **Reply card:** suggestion chip, explanation, confidence, conflict ribbon, and `Preview ration`, `Second opinion`, `Dismiss`. When conflicted, `Second opinion` is primary and `Preview ration` is disabled with the reason.
- **Ration preview:** a two-column before/after table (ingredient, amount, cost, protein/energy, copper), a feed-inventory check per ingredient, and a hard block card when copper is unsafe: "This ration would put copper at X mg/kg, above the Y mg/kg limit for this species. Lower the mineral mix or choose another plan."
- **Apply step:** a confirmation that states the feed cost delta and that the herd's ration will change once; after applying, the card shows the ration id and the new inventory.
- **Consult tracker:** pending, due day, brief quality and the reply notice, with a "still waiting" state past the due day.

Primary flow: notice FCR drift or a mineral flag -> inspect nutrition -> consult -> weigh the conflict -> preview the ration (copper gate) -> apply or decline with a reason -> watch FCR and herd health respond.

## Data and server needs

- Add a `nutrition` projection to `TurnContext`: per-herd ration lines, FCR history, phase, mineral levels with units, copper level and species limit, plus feed inventory by product with kg and value.
- Add a `consultations` list with specialist, arrival day, suggestion, confidence, conflict, `adviceApplied`, second-opinion state and budget used; add consultation ids to `entity-options.ts`.
- Expose the engine's bounded ration recommendation and copper assessment as a `RationPreviewView` in `protocol.ts` rather than recomputing it in the browser.
- Carry the second-opinion block as a typed reason with `enablingTool` so the reply card can explain it and offer the action.
- Surface nutritionist standing from `state.reputation` (`consultation.ts:1540`) as a band, not a hidden score.
- Map `COPPER_RISK`, `SECOND_OPINION_REQUIRED`, `INSUFFICIENT_INVENTORY` and `PRECONDITION_FAILED` to player copy and a next action.

## Accessibility

- Copper bands use text plus a gauge and are announced with the numeric level and the species limit.
- The before/after ration table has row headers, units and a text summary of the biggest changes.
- Money is dollars; feed amounts carry kg or tonnes; FCR is a labelled ratio with a table alternative.
- Reply arrival and the copper verdict are announced in a live region, politely for routine events.
- Reduced motion removes chevron and needle animations; the final numbers remain.
- Forms keep species and phase first and collapse advanced mineral rows; the brief counter is visible.

## Player mental model and learnability

- **Prerequisites:** the student has a herd, knows feed costs money, and can read a simple ratio such as FCR.
- **Likely misconception:** "the nutritionist's plan is automatically safe." She sells feed, and the copper limit is a hard gate regardless of the advice.
- **First success:** consult on a rising FCR, preview a ration change with the before/after table, and apply or reject it with a recorded reason.
- **Teaching order:** read the herd nutrition card, consult, weigh the conflict, check the copper gate, then preview and apply.
- **Safe practice:** the ration preview is non-binding, so a student can compare rations and copper levels before changing feed.

## Usability risks

- **Accepting a product-pushing suggestion without scrutiny** - prevention: the conflict ribbon appears on the reply and conflicted advice cannot be applied until a second opinion clears it (`consultation.ts:813`); recovery: `Second opinion` pre-fills the brief.
- **Applying a copper-unsafe ration** - prevention: the preview shows a hard block with the level, the limit and the excess; recovery: the block suggests lowering the supplement and offers another plan.
- **Trust risk - a no-op "applied" reply** - prevention: a low-confidence reply is labelled "no ration change recommended" and the apply button says what will change; recovery: the journal records that advice was applied with no ration change, and the FCR trend shows nothing moved.
- **Assuming the $120 fee improved production** - prevention: the reply carries an advice-only banner; recovery: the herd card shows a production response only after a ration is applied.
- **Running out of feed after applying** - prevention: the preview checks feed inventory per ingredient; recovery: the shortage message links to the Shop and the ration can be reduced.

## Emotional experience and pacing

- **Before:** mild worry - feed bills are high and FCR is drifting.
- **During:** analytical focus, balancing cost, FCR and mineral safety.
- **After:** confidence when the preview is explicit, or caution when copper blocks a tempting plan.
- **Peak and ending:** the copper gate verdict is the peak; the herd card's FCR trend after the change is the ending. Remove the feeling that advice is a purchase.

## Juice and feedback moments

- **Reply ready** (level 2): the reply card arrives with the conflict ribbon and confidence; reduced motion: static card; sound: soft bell, opt-in.
- **Copper gauge** (level 1): the gauge moves between Safe / Caution / Toxic with the numeric level; reduced motion: same gauge without needle animation; sound: none.
- **Ration applied** (level 3, milestone): feed inventory drops and the FCR trend appends a point; reduced motion: final values; sound: grain scoop, opt-in.
- **Unsafe copper block** (level 2): the block holds with the limit and the excess; reduced motion: static block; sound: none. Manual stays at level 1, the cockpit at 0-1, evidence at 0.

## Open questions

- Do students check the copper gate before applying, or only after a block?
- Is the FCR sparkline readable to someone who has never seen a ratio trend?
- Should the nutritionist's conflict badge ever block a plan, or is the current hard block on apply already too strict?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can consult, preview a ration change and apply or reject it with a recorded reason.
- [ ] Advice alone never changes FCR, feed or herd state.
- [ ] The conflict of interest is visible before a product recommendation is accepted.
- [ ] An unsafe copper ration is blocked with the numbers, regardless of the advice.
- [ ] Feed cost and inventory update exactly once after applying.
- [ ] The pending consult, due day and reply notice are inspectable.
- [ ] Budget and out-of-scope rejections charge nothing.
- [ ] Cancellation shows standing and fee consequences first.

## Core dependencies (out of scope)

- Feed composition, FCR production response, mineral metabolism and copper toxicity thresholds are engine-owned (`livestock-nutrition.ts:77`); the UX displays that model and does not invent a second one.
- The full ration optimizer and feed catalog are core systems; the preview reads their values.
- Whether the conflict should force a second opinion is a core rule (`consultation.ts:813`); the UX can only surface and explain it.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - `Guided Farm`: no herd nutrition card, no "Ask a nutritionist" verb, no ration preview and no feed link. The consult is a specialist line (`action-catalog.ts:1250`) and its record sits in `InfoDesk` beside sensors. - _likely addressed - verify_ (wave: "consult reply card")
  - The copper gate exists only as an engine error. `assessCopperRisk` is called at `consultation.ts:870`, and a failure returns `COPPER_RISK` with a band and note (`consultation.ts:877`); `language.ts:32` has no explanation for it, so a student sees a raw code after committing. - _likely addressed - verify_ (wave: "consult reply card")
  - The second-opinion requirement is a hard block (`consultation.ts:813`) that returns `SECOND_OPINION_REQUIRED` with an enabling tool string. Nothing on screen warns that a conflicted reply cannot be applied, and `resolve_second_opinion` (`registry/consultation.ts:279`) is buried in the same generic form. - _likely addressed - verify_ (wave: "consult reply card")
  - `apply_advice` needs a consultation id typed by hand because consultations are not in `entity-options.ts`; the record id must be hunted in `InfoDesk` or the inbox. - _likely addressed - verify_ (wave: "consult reply card")
  - No before/after ration table. The engine writes feed-lot components, mineral supplementation and a ration id (`consultation.ts:951`), but the player sees none of that as a comparison of cost, protein/energy or copper. - _likely addressed - verify_ (wave: "consult reply card")
  - The conflict ribbon and the "sells feed" disclosure are never shown, even though the conflict changes what can be applied. - still open
  - A low-confidence reply still "applies" as a no-op that marks `adviceApplied` (`consultation.ts:898`), which will look like a silent failure without copy. - _likely addressed - verify_ (wave: "consult reply card")
  - `AIScreen`: no "copper gate passed/blocked" decision line; the trace lists `manage_consultation` and `apply_advice` as tool names. - _likely addressed - verify_ (wave: "consult reply card")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
