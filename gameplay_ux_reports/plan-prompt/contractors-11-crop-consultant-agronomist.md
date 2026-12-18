# Crop consultant / agronomist - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-11-crop-consultant-agronomist.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: the paid crop consult, the conflict-disclosed reply, the gated spray/fertilize actions and the Pest desk's scouting plus triage wizard all exist, and the reply card now shows confidence, reply state, second-opinion state and a data-driven "Act on this" button. But there is still no crop-health entry point for the agronomist, no action plan, no spray-day confirm, and the two surfaces that publish her price disagree on her reply lag.

## What the prompt asks for

- Consult an agronomist from the crop health card: $150, a three-day reply, a crop topic and a brief of 12-4000 characters with a counter and a symptom checklist.
- Make the conflict of interest visible before the player acts on a "treat" suggestion, since she also sells inputs.
- Keep advice and intervention separate: no crop state changes until a real spray or fertilizer tool runs.
- Teach scouting, PHI/REI and label gates around any actual spray.
- Preserve the duality: the same expert appears as a paid information source and as a specialist, with agreeing price and bias.
- Guided Farm: consultant panel, brief composer, reply card with a "sells inputs" ribbon, action plan card, second-opinion flow and a spray-day panel.
- Manual: the consultation form, spray and fertilizer forms, the `crop_consultant` directory entry and a professional-fee ledger line.
- AI cockpit: the brief, the wait, the conflict handling, the chosen gated spray or no action, and a decision line.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crop health card with scouting findings and "Ask an agronomist" | partial | partial | no | The Pest desk shows scouting records, a scouting count and a triage wizard (`pest-desk.tsx:159,307,320-333`; `pest-triage-wizard.tsx:22,234,286-291,354-387`), and the Crop desk shows nutrient gauges and the nutrient check (`crop-desk.tsx:718-719,809-844,856-908`), but neither offers a consult verb. |
| $150 fee, three-day reply, topic crop | partial | partial | partial | `SPECIALISTS.agronomist` is $150/3 days (`consultation.ts:45-52`), while the information-source table publishes $150 but a one-day lag (`info-network.ts:73-81`). The fee is shown only after booking (`info-desk.tsx:305-310`). |
| Conflict of interest visible before acting | partial | partial | partial | The reply card shows the conflict note (`info-desk.tsx:340-347`) and the source catalog says "sells what it recommends" (`:1747-1751`), but the booking form shows neither. The engine forces `seek_second_opinion` for conflicted crop `treat`/`change_plan` replies (`consultation.ts:694-700`). |
| Advice versus intervention kept separate | partial | partial | no | `consultEnablingTool` maps crop suggestions to real tools (`consultation.ts:1186-1199`) and the reply card opens the enabling action (`info-desk.tsx:237-255,348-366`), but there is no "advice only - your crop has not changed" banner. |
| Second-opinion flow | partial | partial | no | The resolver accepts crop consults (`consultation.ts:1084-1166`) but without a second paid id reads the free extension bulletin (`:1103,1144-1165`); the reply card has no second-opinion button, only "Act on this" (`info-desk.tsx:348-366`). |
| Action plan card linking to spray or fertilize | partial | partial | no | "Act on this" pre-fills the enabling tool in the generic dialog (`info-desk.tsx:237-255,348-366`); there is no plan card with expected cost or gates. |
| Spray-day panel with PHI, REI and cost | partial | partial | no | The Pest desk label catalog shows PHI/REI/rainfast/buffer (`pest-desk.tsx:1996-1999,2081`), the Crop desk shows field PHI/REI checks (`crop-desk.tsx:1190-1222`), and spray gates are hard (`field-work.ts:375`; `application-constraints.ts:629-643,1549-1558`). Nothing combines rate x acres, total cost, PHI/REI dates and weather in one confirm surface. |
| Scout field | yes | yes | partial | `scout_field` is a first-class action (`field-work.ts:699`) surfaced by the Pest desk and its triage wizard (`pest-desk.tsx:320-333`). |
| Brief composer with symptoms and live summary | no | partial | partial | The brief is a plain string on the generic form (`registry/consultation.ts:77`; `action-catalog.ts:2694-2716`); minimum length is server-side only (`consultation.ts:105,413-416`). |
| Pending consult and overdue "still waiting" | yes | partial | partial | The countdown renders "reply in N days" or "reply was due N days ago" (`info-desk.tsx:268-278`), inside the generic inbox (`:1793-1819`). |
| Agronomist standing visible | partial | partial | no | Booking and settlement adjust `agronomist` and `crop_consultant` (`consultation.ts:558-572,771-783`) and `cropConsultantStanding` exists (`:1671-1682`), but only the generic reputation slice (`observe-views.ts:5412-5426`) and counterparty plan (`counterparty-plan.ts:501-620`) show it. |
| Professional-fee ledger line | partial | yes | partial | The $150 posts to `professional_fees` (`consultation.ts:523-540`), visible only in the generic journal/ledger (`journal-panel.tsx`). |
| AI conflict-handling decision line | no | no | no | `domainOfTool` has no `manage_consultation` mapping (`decision-trace.ts:94-103`); the panel groups tool calls by domain only (`decision-trace-panel.tsx:351-381`). |

## Gaps

- No "Ask an agronomist" verb exists on a crop, a field or a pest record; the only path is the generic specialist action list (`action-catalog.ts:2694-2716`).
- The form asks for `specialistId: agronomist`, `topic: crop` and `brief` as free text with no pickers and no suggested values (`action-catalog.ts:2694-2716`; `registry/consultation.ts:77`).
- The brief is silently truncated to 500 characters when stored (`consultation.ts:511`), and no 4000-character maximum is enforced, so a detailed symptom narrative loses detail the reply never mentions.
- The two published surfaces contradict each other on reply lag: one day (`info-network.ts:73-81`) versus three (`consultation.ts:45-52`). A student who plans around the wrong number misses the reply.
- The conflict badge appears at reply time, not at booking, and the source catalog's warning is a different wording on a different tab (`info-desk.tsx:1747-1751` versus `:340-347`).
- (partly fixed) The reply card now shows confidence (`info-desk.tsx:311-316`), but it still does not show that the crop is unchanged, and the consultant's bias is not shown on the reply (`:153-173`).
- The second opinion is not a second paid opinion by default: it reconciles against the free extension bulletin (`consultation.ts:1103,1144-1165`), which undercuts the "pay for a conflicting view" lesson.
- No spray-day confirm surface exists; PHI/REI live in a label catalog and a field check, separate from the spray form (`pest-desk.tsx:1996-1999`; `crop-desk.tsx:1190-1222`).
- A missing nutrient is silently omitted from the gauge row (`crop-desk.tsx:823-825`) and from the nutrient-check sentence (`:865-887`), so a student cannot tell an unmeasured value from a healthy one.
- The budget counters the alert carries are dropped by the card (`consultation.ts:1398-1405,1441-1445` versus `info-desk.tsx:153-173`), so the 24/6 budget is invisible at the moment of spending.
- (new) The two aliases `manage_consultation` and `request_consultation` remain separately advertised (`registry/consultation.ts:32-34`; `registry.ts:922-925,936-940`), so the player can see two near-identical consult forms and no clue which one carries status/cancel.

## Proposed UX

- **Crop health card.** A header row with growth stage, pest pressure and a nutrient chip, then two verbs: "Ask an agronomist" and "Treat the field". A one-line distinction: "Advice does not change the crop; a spray or fertilizer pass does."
- **Consultant panel.** "$150 · replies in 3 days · crop specialist · standing 61/100", a confidence meter and a prominent amber ribbon "May profit from recommendations". Budget chips: "3 of 24 consults this year · 1 of 6 with her".
- **Brief composer.** Field and crop as named pickers with stage, a symptom checklist (spots, yellowing, chewing, wilting, nutrient flag), a brief box with a live counter and two examples, and a "What the consultant sees" summary that updates live.
- **Reply card.** "Advice only" chip, suggestion, one paragraph, confidence as a percentage and a word, the published bias as "leans optimistic +0.12", the conflict ribbon, and buttons "Review treatment", "Second opinion", "No action", "Dismiss".
- **Conflict default.** When the reply is low-confidence or the consultant is conflicted, "Second opinion" becomes the primary button and "Treat" is secondary.
- **Action plan card.** The concrete next step with rate, acres, product, estimated total, PHI/REI gate and a "Preview the pass" button; a locked row carries the reason plus the enabling action.
- **Spray-day panel.** Product, rate x acres, total cost, PHI and REI as dates plus day counts, weather window, pollinator warning and a confirm step. A block reads "This field cannot be sprayed for another 4 days (PHI). Harvest on day 212 is at risk."
- **Decision record.** "No action" records an optional reason so the season recap can show advice that was consciously declined.
- **Information-source entry.** The `crop_consultant` row shows the same $150, the same lag and the same bias disclosure as the consultant panel, ideally from one projection.

## Data and server needs

- Publish one agronomist projection combining `SPECIALISTS.agronomist` (`consultation.ts:45-52`), `cropConsultantStanding` (`:1671-1682`) and the `crop_consultant` source entry (`info-network.ts:73-81`) so price, lag and bias cannot disagree.
- Extend `ConsultationAlert` (`consultation.ts:1380-1419`) with `bias`, `accuracy`, `adviceOnly`, `replyKind` and the conflict flag already available on the record.
- Surface the budget fields already emitted (`consultation.ts:1398-1405,1441-1445`) in the frontend card interface (`info-desk.tsx:153-173`).
- Route `consultEnablingTool` for crop replies to the real gated tool by suggestion and publish its cost preview (`consultation.ts:1186-1199`).
- Expose a spray preview from `application-constraints.ts` (PHI/REI dates, label limits, pollinator risk) so the panel does not recompute labels.
- Allow a paid second opinion: create a second record with its own brief and fee, then reconcile with `secondId` (`consultation.ts:1105-1143`).
- Record the player's no-action decision in the consultation record so the journal and recap can cite it.

## Accessibility

- The conflict ribbon uses icon, text and a title - never colour alone - and its text is part of the reply card's accessible name.
- Suggestion chips have plain-language definitions on focus ("treat = apply a control now").
- Forms keep field/crop first and collapse advanced rate options; money in dollars, rates with units, PHI/REI as dates plus day counts.
- Reply arrival is announced in a live region and focus can move from the alert to the card.
- Reduced motion removes drifting pest icons; the symptom list remains.
- At 360 px the consultant panel, reply card and spray-day panel stack with no horizontal overflow, and "Treat"/"Second opinion" keep 44 px targets.
- Axe is clean for serious/critical; the PHI/REI block is announced as text, not colour.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a crop symptom and knows a spray needs a label and a window.
- **Likely misconception:** "the consultant is neutral." She also sells inputs, so the conflict ribbon is shown before a "treat" suggestion is acted on.
- **First success:** scout, consult, then either run a gated spray or record a no-action decision with a reason.
- **Teaching order:** read symptoms, write a useful brief, weigh advice with its bias, then act through the real tool.
- **Safe practice:** the reply card's "Second opinion", "No action" and "Dismiss" paths let a student practise judgment before any spray is booked.

## Usability risks

- **Acting on a conflicted "treat" suggestion** - prevention: a conflicted or low-confidence reply makes "Second opinion" primary; recovery: the action plan links to the gated spray with PHI/REI and cost.
- **Assuming the fee fixed the crop** - prevention: the reply card says "advice only - your crop has not changed"; recovery: the journal ties any change to the treatment, not the consult.
- **Spraying inside a PHI window** - prevention: the spray-day panel shows PHI and REI dates; recovery: the block names the dates and the harvest risk (`application-constraints.ts:629-643`).
- **Trust risk: two prices for one consultant** - prevention: one projection feeds the panel and the directory; recovery: a mismatch is treated as a defect, not a rounding.
- **A missing confidence or bias value shown as neutral** - prevention: with no confidence the card says "confidence not stated" instead of filling a green meter; recovery: the second-opinion path stays primary.
- **An unmeasured nutrient read as 0** - prevention: untested values read "not tested"; recovery: the panel offers a soil test and the reply names what was assumed.

## Emotional experience and pacing

- **Before:** uncertainty - something is eating the crop and the right response is unclear.
- **During:** healthy skepticism while reading advice that may be self-serving.
- **After:** justification when the treatment works, or satisfaction when declining was right.
- **Peak and ending:** the conflict ribbon appearing on a treat suggestion is the peak; the recorded decision is the ending. Remove the feeling of being sold to.

## Juice and feedback moments

- **Reply ready** (Guided Farm 2 / Manual 1 / AI 0): the card lands with a live-region notice and the conflict ribbon if flagged; reduced motion: static card; sound: soft bell, opt-in.
- **Second opinion chosen** (Guided Farm 1 / Manual 1 / AI 0): the new brief pre-fills and the budget chip decrements; reduced motion: same; sound: none.
- **Spray applied** (Guided Farm 3 at the first successful pass / Manual 1 / AI 0): the field treatment shows and the symptom list updates; reduced motion: final symptom list; sound: sprayer hiss, opt-in.
- **PHI/REI block** (Guided Farm 1 / Manual 1 / AI 0): the block shows the dates and the harvest-risk text; reduced motion: same; sound: none.

## Open questions

- Do students notice the conflict ribbon before clicking "treat", or only afterwards?
- Is $150 advice most useful early when symptoms are vague, or late when a decision is close?
- Should a conflicted reply ever be blocked outright rather than nudged toward a second opinion?

## Acceptance criteria

- [ ] A student can scout, consult and then either treat or decline, with the reason recorded.
- [ ] The reply never changes crop state, and the conflict of interest is visible before acting.
- [ ] A low-confidence or conflicted reply steers to a second opinion.
- [ ] Spray/fertilize shows label, PHI/REI, cost and a confirmation before applying.
- [ ] The fee posts once, and the treatment cost posts separately.
- [ ] The specialist and information-source surfaces show the same price, lag and bias.
- [ ] Out-of-scope and budget rejections charge nothing and name the right specialist.
- [ ] The pending consult and its due day are inspectable.
- [ ] The brief is bounded with a live counter, crop and field are pickers named by visible state, and the fee is beside Submit.
- [ ] The advice receipt says the crop did not change; the treatment receipt lists cost and PHI/REI; both stay in-dialog until dismissed.
- [ ] The spray-day panel shows rate x acres, total and PHI/REI dates before Confirm, and a block names the first legal date.
- [ ] An unmeasured nutrient or unstated confidence reads "not tested"/"not stated", never 0 or neutral.
- [ ] At 360 px there is no overflow, targets meet 44 px, the reply-to-spray path is keyboard-complete with Escape and focus return, and axe is clean for serious/critical.

## Core dependencies (out of scope)

- Crop-pest dynamics, nutrient response, advice accuracy/bias and the effect of a treatment are engine-owned. The UX only makes them visible.
- The full label/chemical catalog and PHI/REI rules are core compliance systems; the UI reflects them.
- Whether the consultant's conflict should force a second opinion is a core rule question; the UX can strongly nudge but cannot change the rule.
