# Nutritionist - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-12-nutritionist.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the ration card, mineral/copper readout, the copper-risk dry run and the copper-gated advice application are real, but there is no nutritionist entry point, no ration before/after preview and no FCR trend for a living herd; applying the advice is a raw tool action that picks the herd for the player.

## What the prompt asks for

- Consult a nutritionist for ration, FCR, phase-feed and mineral advice: $120, a two-day reply, a nutrition topic and a brief of 12-4000 characters.
- Make copper safety a hard, visible check: no advice can create a toxic ration.
- Show the conflict of interest before a ration change and make a second opinion an easy, legitimate move.
- Keep advice and ration changes separate, with feed inventory and cost impact visible.
- Preserve the specialist's standing and the pending-consult record.
- Guided Farm: herd nutrition card with ration, FCR, phase, minerals and a copper gauge, plus the "Ask a nutritionist" verb, composer, reply card, ration preview and feed link.
- Manual: the consultation form, ration/feed tools, copper-risk panel and professional-fee ledger line.
- AI cockpit: the FCR problem, consult, reply, copper check and the proposed or rejected ration change, with a "copper gate passed/blocked" decision line.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd nutrition card with ration, FCR, phase, minerals, copper gauge | partial | partial | no | The Feed tab shows `RationCard` with completeness, missing components and the change-penalty clock (`animals-desk.tsx:464-570`), and the Health tab shows copper band, dose, toxic level and margin (`:706-760`; `herd-plan.ts:1428-1444`). No FCR trend exists for a live herd, and no phase-feed mismatch readout ties the herd's phase to its ration. |
| "Ask a nutritionist" verb | no | partial | partial | No herd verb; booking is the generic specialist form (`action-catalog.ts:2657-2688`) for `manage_consultation` (`registry/consultation.ts:142-143`). |
| $120 fee and two-day reply visible | partial | partial | partial | `SPECIALISTS.nutritionist` is $120/2 days (`consultation.ts:52-59`); the reply card shows the fee after booking as "charged at request" (`info-desk.tsx:304-309`). |
| Conflict of interest before a ration change | partial | partial | no | The reply card shows the conflict note (`info-desk.tsx:339-346`); applying conflicted advice is refused until a second opinion clears it (`consultation.ts:885-898`). Nothing warns before booking. |
| Copper safety as a hard gate | yes | yes | partial | `assess_copper_risk` is a read-only dry run (`w3-read-tools.ts:544-560`) surfaced as "Assess copper risk" (`action-catalog.ts:526-534`); `applyNutritionistAdvice` blocks a poisoned mineral lot (`consultation.ts:936-962`). The ration preview does not compute copper live. |
| Ration before/after preview | no | partial | no | `RationCard` renders the current ration only (`animals-desk.tsx:516-560`); the feed action opens the generic feed form, with no feed-cost, protein/energy or copper columns. |
| Apply the ration from the reply | no | partial | no | Only `manage_consultation action=apply_advice` with a `consultationId` (`registry/consultation.ts:258-273`), an input hidden under "More arguments" (`action-catalog.ts:2679-2683`). It auto-selects a dairy cow or the first herd (`consultation.ts:903-905`). |
| Feed inventory check and shortage copy | partial | partial | partial | `RationCard` lists missing components (`animals-desk.tsx:506-545`); applying selects backed feed lots and fails with `INSUFFICIENT_INVENTORY` when they cannot cover a kilogram (`consultation.ts:914-927,1000-1007`). No Shop link in the UI. |
| Second opinion | partial | partial | no | The resolver accepts nutrition (`consultation.ts:1076-1085`) but reads the free extension bulletin by default (`:1115-1177`); the conflict gate names `resolve_second_opinion` (`:895`). |
| Pending consult, due day, reply notice | yes | partial | partial | Countdown from `arrivalDay` (`info-desk.tsx:268-277`), in the generic inbox (`:1797-1815`). |
| Nutritionist standing visible | partial | partial | no | `nutritionistConsultStanding` exists (`consultation.ts:1672-1684`) and reputation moves on booking and settlement (`:573-581,780-782`), but only the generic reputation slice (`observe-views.ts:5426-5443`) shows it. |
| Professional-fee ledger line | partial | yes | partial | The fee posts to `professional_fees` (`consultation.ts:524-540`), visible only through the generic journal/ledger (`integrity-desk.tsx:456`). |
| AI copper-gate decision line | no | no | no | The trace humanizes tool names only (`decision-trace-panel.tsx:44-60`); `manage_consultation` has no domain mapping (`decision-trace.ts:1-20`). |

## Gaps

- The copper gauge is excellent evidence, but there is no verb beside it: a student who sees a toxic margin has no "Ask a nutritionist" or "Adjust the ration" path from the herd page (`animals-desk.tsx:706-760`).
- FCR is only published on a sold meat-chicken lot (`animal-care.ts:1361-1390`); a herd card cannot show a trend, so the prompt's central "FCR is drifting" trigger has no visible signal.
- Applying advice chooses the herd in the engine: `dairy_cow` first, else `livestock[0]` (`consultation.ts:903-905`). The player is not asked which herd gets the ration.
- The apply action is not a visible product: it is a value typed into `action` plus a `consultationId` under More arguments (`registry/consultation.ts:258-273`; `action-dialog.tsx:623-627`).
- The brief is silently truncated to 500 characters when stored (`consultation.ts:512`), and no 4000-character maximum is enforced, so a detailed ration history loses detail the reply never mentions.
- No before/after ration table exists, so feed cost, protein/energy and copper cannot be compared before Apply (`animals-desk.tsx:516-560`).
- A conflict reply cannot be consumed until a second opinion clears it (`consultation.ts:885-898`), yet the second opinion defaults to the free extension bulletin (`:1115-1177`) and the card does not explain the hold.
- The copper failure returns the band, a note and an enabling tool but no suggested fix amount (`consultation.ts:948-960`), and the feed-shortage failure names no product or Shop link (`:920-927`).
- No nutritionist/phase-feed panel exists: the herd page shows a phase for poultry batches and ration switches but never compares it with the ration (`herd-plan.ts:1514-1523,1764-1803`).
- Budget counters are dropped by the reply card (`consultation.ts:1447-1460` versus `info-desk.tsx:153-172`).
- The advice receipt is absent: nothing states the fee changed no feed or herd state.

## Proposed UX

- **Herd nutrition card.** On the Feed tab: ration completeness, FCR last value and a sparkline with a table fallback, growth phase, mineral rows and a copper gauge with Safe / Caution / Toxic bands and the numeric mg/kg. Two verbs: "Ask a nutritionist" and "Adjust the ration".
- **Nutritionist panel.** "$120 · replies in 2 days · nutrition specialist · standing 58/100", a confidence meter and an amber "May profit from feed sales" badge. Budget chips: "3 of 24 this year · 1 of 6 with her".
- **Brief composer.** Species and phase pickers, current feed, a symptom checklist, a brief with a live counter and examples, and a "What the nutritionist sees" summary.
- **Reply card.** "Advice only" chip, suggestion, explanation, confidence, bias, conflict ribbon, and buttons "Preview ration", "Second opinion", "Dismiss". If the conflict holds the advice, an inline line: "This advice needs a cleared second opinion before it can touch the ration."
- **Ration preview sheet.** Two columns, before and after: ingredient, kg, cost, protein/energy and copper. Rows are bounded by feed stock in kg, and Apply is disabled only with a row-level reason ("Copper 42 mg/kg would exceed the 40 mg/kg limit; lower the mineral mix").
- **Copper gate.** The gauge and the preview share one band vocabulary; Apply stays blocked while the plan is toxic, even if the reply recommends it.
- **Receipt.** Feed cost delta, copper level, expected FCR direction, inventory after, and the herd affected.
- **Herd picker.** A named picker in the preview, defaulting to the herd whose card opened it - never an engine-chosen herd.

## Data and server needs

- A nutrition desk projection with `nutritionistConsultStanding` (`consultation.ts:1672-1684`), the copper curve, feed lots, phase and FCR history.
- Make `applyNutritionistAdvice` take a `herdId` argument, or derive it from the opening context, instead of choosing the first dairy cow (`consultation.ts:903-905`).
- Extend `ConsultationAlert` with `bias`, `accuracy`, `adviceOnly`, `conflictHeld` and `adviceApplied` (`consultation.ts:1394-1434`).
- Publish an FCR history per herd from production records; today the ratio is only on a sold lot (`animal-care.ts:1361-1390`).
- Expose a ration preview function that computes cost, protein/energy and copper without consuming a lot, reusing `assessCopperRisk` (`consultation.ts:942-947`).
- Return structured shortage data (product, kg needed, kg on hand) so the UI can link to the Shop (`consultation.ts:920-927`).
- Allow a paid second opinion with its own brief and fee, reconciled with `secondId` (`consultation.ts:1117-1155`).

## Accessibility

- Copper bands use text plus a gauge and are announced with the numeric level: "Copper 42 mg/kg - toxic above 40".
- Before/after tables have row headers and a text summary of the biggest changes; at 360 px they collapse to paired rows per ingredient without horizontal overflow.
- Money in dollars, feed in kg or tonnes with units, FCR as a labelled ratio.
- Reply arrival is announced in a live region; ingredient steppers keep 44 px targets.
- Reduced motion removes chevron and needle animations; the FCR trend has a table alternative.
- Forms keep species/phase first and collapse advanced mineral rows.
- Axe is clean for serious/critical, the gauge's text alternative matches the visible band, and Apply is named by its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has a herd, knows feed costs money, and can read a simple ratio like FCR.
- **Likely misconception:** "the nutritionist's plan is automatically safe." She sells feed, and copper limits are a hard gate regardless of the advice.
- **First success:** consult on a drifting FCR, preview a ration change with the before/after table, and apply or reject it with a recorded reason.
- **Teaching order:** read the herd nutrition card, consult, check the copper gate, then preview and apply.
- **Safe practice:** the ration preview is non-binding, so a student can compare rations and copper levels before changing feed.

## Usability risks

- **Accepting a product-pushing suggestion without scrutiny** - prevention: conflict ribbon on the reply and a cleared-second-opinion requirement before apply (`consultation.ts:885-898`); recovery: the second-opinion brief pre-fills.
- **Applying a copper-unsafe ration** - prevention: a hard red block with the limit and the excess; recovery: the block suggests lowering the supplement and links to the mineral row.
- **Assuming the $120 fee improved production** - prevention: an advice-only banner; recovery: the herd card shows a response only after a ration is applied.
- **Applying the ration to the wrong herd** - prevention: the preview names the herd and asks; recovery: the herd picker can change it before Apply (`consultation.ts:903-905`).
- **Running out of feed after applying** - prevention: the preview checks feed inventory; recovery: the shortage message links to the Shop and the ration can be reduced.
- **A missing FCR or copper value shown as safe/zero** - prevention: an unmeasured value reads "not available" and the band says "cannot assess", never Safe; recovery: the preview can run the copper check before Apply.

## Emotional experience and pacing

- **Before:** mild worry - feed bills are high and FCR is drifting.
- **During:** analytical focus, balancing cost, FCR and mineral safety.
- **After:** confidence when the preview is explicit, or caution when copper blocks a tempting plan.
- **Peak and ending:** the copper gate verdict is the peak; the herd card's FCR trend after the change is the ending. Remove the feeling that advice is a purchase.

## Juice and feedback moments

- **Reply ready** (Guided Farm 2 / Manual 1 / AI 0): the reply card arrives with the conflict ribbon and confidence; reduced motion: static card; sound: soft bell, opt-in.
- **Copper gauge** (Guided Farm 1 / Manual 1 / AI 0): the gauge moves between Safe / Caution / Toxic with the numeric level; reduced motion: same gauge, no needle animation; sound: none.
- **Ration applied** (Guided Farm 3 at the first successful ration / Manual 1 / AI 0): feed inventory drops and the FCR trend appends a point; reduced motion: final values; sound: grain scoop, opt-in.
- **Unsafe copper block** (Guided Farm 2 / Manual 1 / AI 0): the red block holds with the limit and the excess; reduced motion: static block; sound: none.

## Open questions

- Do students check the copper gate before applying, or only after a block?
- Is the FCR sparkline readable to someone who has never seen a ratio trend?
- Should the nutritionist's conflict badge ever block a plan, or is a strong nudge enough?

## Acceptance criteria

- [ ] A student can consult, preview a ration change and apply or reject it with a recorded reason.
- [ ] Advice alone never changes FCR, feed or herd state.
- [ ] The conflict of interest is visible before a product recommendation is accepted.
- [ ] An unsafe copper ration is blocked with the numbers, regardless of the advice.
- [ ] Feed cost and inventory update exactly once after applying.
- [ ] The pending consult, due day and reply notice are inspectable.
- [ ] Budget and out-of-scope rejections charge nothing.
- [ ] Cancellation shows standing and fee consequences first.
- [ ] The consult and the ration application each end in an in-dialog receipt, and the fee alone changes no herd or feed state.
- [ ] Ration amounts are bounded by feed stock and unit-labelled in kg, and the copper level is computed and shown before Apply.
- [ ] An unavailable FCR or copper value reads "not available", never 0 or Safe.
- [ ] The herd receiving the ration is chosen by the player, not by the engine.
- [ ] At 360 px there is no overflow, targets meet 44 px, the flow is keyboard-complete with Escape and focus return, axe is clean for serious/critical, and a test names the copper gate.

## Core dependencies (out of scope)

- Feed composition, FCR production response, mineral metabolism and copper toxicity thresholds are engine-owned. The UX displays their model; it does not invent a second one.
- The full ration optimizer and feed catalog are core systems; the preview reads their values.
- Whether the conflict should force a second opinion is a core rule; the UX can only surface and encourage it.
