# Qualification and daylight gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/operations/14-qualification-daylight-gate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Gate outcomes are already visible as plain text on each work-order line: "operator not qualified", "no daylight" and "machine service due" (`src/_astro/src/components/game/work-orders-desk.tsx:140-146`), backed by engine-published booleans (`src/_elysia/app/src/protocol.ts:4669-4671`). The Crew panel shows skill, fatigue, morale, certifications, injury and time-off per worker (`src/_astro/src/components/game/workforce-panel.tsx:90-158`). What is missing is the assignment experience: no grouped eligible/ineligible picker with reasons, no authority level, no daylight time range, no fatigue word or rest action, no swap, no next-up indicator, and no binding receipt. The crew is shown as roles and ids, not as people.

## What the prompt asks for

- Skill, authority, fatigue and daylight availability visible before assignment.
- Binding gated by skill and authority for the operation.
- An over-tired operator fails the gate instead of binding anyway.
- Only operators inside daylight hours are considered.
- The next eligible queued order is chosen, not passed over.
- An order with no eligible operator stays queued with a reason.
- A Crew board with skill badges, authority, fatigue meter and "available until dusk".
- An Assign dialog grouping eligible workers first, ineligible below with reasons.
- A binding receipt naming worker, hours, operation and daylight window, with Swap.
- Fatigue recovery via a Rest action, and a worker card that names people not ids.
- No raw worker id, skill code or JSON on a player surface.
- Keyboard listbox path, 360 px with no overflow and 44 px targets.

## Current UX support

Legend: yes = the surface exists and reads engine values; partial = the surface exists but omits a required fact or control; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crew board exists | yes | partial | no | `workforce-panel.tsx:47-177` |
| Skill per worker | yes | yes | no | "skill N.NN", `workforce-panel.tsx:140-153` |
| Fatigue per worker | partial | partial | no | Raw number "fatigue N", `:145-147`; no meter or word |
| Certifications per worker | partial | partial | no | "cert: ...", `:151-153`; codes, not plain names |
| Authority level | no | no | no | Not read in `workforce-panel.tsx`; absent from `WorkOrderView` |
| Daylight window / "until dusk" | no | no | no | `work-window-strip.tsx` is crop windows, not daylight |
| Qualification gate outcome | yes | yes | no | "operator not qualified", `work-orders-desk.tsx:140-142` |
| Daylight gate outcome | yes | yes | no | "no daylight", `work-orders-desk.tsx:143` |
| Machine service gate outcome | yes | yes | no | "machine service due", `work-orders-desk.tsx:144-146` |
| Fatigue gate outcome | no | no | no | No fatigue-related order chip; only the worker number |
| Assign dialog with grouped picker | no | no | no | No assign verb in order lines; generic catalog buttons `:478-492` |
| Swap / Rest actions | no | no | no | Shortcuts are hire/manage/train/fire, `workforce-panel.tsx:15-28` |
| Next-up indicator with reason | partial | partial | no | Queue order by priority/due, `work-orders-desk.tsx:77-90`, `:291-354`; no "why this one" |
| Binding receipt with window and fatigue after | no | no | no | Generic dialog receipt, `action-dialog.tsx:492-560` |
| Named people instead of ids | no | no | no | Role defaults to "worker" and id printed, `workforce-panel.tsx:92-123` |

## Gaps

- **No Assign dialog and no picker.** Order lines show gate outcomes but no way to assign an operator; the only buttons are a generic catalog strip (`work-orders-desk.tsx:478-492`). The Crew panel shortcuts are hire/manage/train/fire (`workforce-panel.tsx:15-28`), not assign or rest.
- **Ineligible reasons are not grouped.** Each order chip states one Boolean reason (`work-orders-desk.tsx:140-146`), but a player cannot see, for one operation, which workers qualify and why each other worker does not. No certification or fatigue reason is tied to a worker.
- **Fatigue is a bare number.** "fatigue 72" (`workforce-panel.tsx:145-147`) has no meter, no word ("tired", "exhausted") and no rest action. A player cannot tell whether 72 blocks binding.
- **Authority and daylight windows are absent.** The worker card shows skills, wage, fatigue, morale and certifications (`:140-153`) but no authority level and no "available until dusk" time range. `work-window-strip.tsx` is a crop-window surface, not a daylight gate.
- **Skill/cert names are codes.** Certifications are joined as raw strings (`workforce-panel.tsx:151-153`) and the worker is identified by role plus id (`:92-123`), not by a name.
- **No next-up explanation.** `queueRows` (`:77-90`) and the "Why this order?" disclosure (`:328-349`) explain priority, due day and fairness, but not which order was *chosen* because an operator qualified for it.
- **No binding receipt.** The action dialog's `ReceiptStage` (`action-dialog.tsx:492-560`) does not name the worker, hours, operation, daylight window or fatigue after.
- **Missing values are dropped, not explained.** Skill/wage/fatigue are rendered only when present (`workforce-panel.tsx:141-153`); an unpublished fatigue is silently absent rather than "fatigue not available", so an unknown can read as rested.

## Proposed UX

- **Crew board, humanised.** Show each worker by name where published, with skill badges in plain words, an authority level, a fatigue meter plus a word ("rested / tired / exhausted"), and a time range "06:10 - 19:40" with "available until dusk". Certifications read by plain name; ids go into a details disclosure. Add a Rest action to the card.
- **Assign dialog with grouped picker.** Open from a work-order line. Group eligible workers first, each with why they qualify, then ineligible workers below with a named reason ("needs spraying certificate", "too tired", "off shift after dusk"). Default to the first eligible worker, never a disabled one. Hours are bounded to the worker's remaining daylight and shift.
- **Preview and receipt.** The preview names the worker, qualifiers for this operation, fatigue before -> after and the daylight left. Commit ends in a receipt inside the dialog with the worker, hours, operation, daylight window used and fatigue after, plus a "Swap" action that releases the old worker and binds another eligible one.
- **Order card and next-up.** Show "Waiting - no qualified operator free" with the missing requirement per worker. Add a "Next up" line naming the queued order that will bind and why earlier orders wait; reuse the existing queue list (`work-orders-desk.tsx:291-354`) as the source.
- **Honest unavailable states.** An unpublished fatigue reads "fatigue not available" and the gate is treated as unknown, never as rested. The existing Boolean chips (`work-orders-desk.tsx:140-146`) stay as the authoritative gate outcome.
- **Mode variants.** Manual keeps the assignment tool form with an operator picker; the AI cockpit shows the binding decision, gate results and the next queued order beside the call. No new desk.

## Data and server needs

- Publish per-worker authority level, a plain-language name, a fatigue band and a daylight window on `WorkerView`; today `workforce-panel.tsx` reads only skill, wage, fatigue, morale and certifications from raw records.
- Publish per-operation gate reasons (skill, authority, fatigue, daylight) for each candidate worker, so the Assign dialog's ineligible group can carry a named reason. The current `WorkOrderView` has only Boolean outcomes (`protocol.ts:4669-4671`).
- Publish the chosen next queued order and the reason earlier ones wait, from the scheduler's own selection.
- Translate certification codes into plain names server-side or via a shared label map, keeping raw codes in a details disclosure.
- Redaction: worker ids and internal skill codes are operator diagnostics; player copy uses names and plain skill names.

## Accessibility

- Eligibility is text plus icon; dimmed names still announce their reason. Fatigue uses a meter plus a word, not colour alone. Daylight is a time range, not just a tint on the field.
- The Assign dialog opens with focus on the operator picker; arrow keys move through eligible then ineligible groups, each group announced, Enter assigns, Escape returns focus to the order card.
- Reduced motion: the fatigue meter updates without animation. Sound is opt-in: a soft confirmation on assignment and a gentle warning at exhaustion.
- At 360 px worker cards stack badges and meter, reason text wraps under each name, and worker rows and Rest are 44 px targets with no horizontal overflow. Axe must be clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows people do the work and can get tired.
- **Likely misconception:** "Any free worker can run any machine." The grouped eligibility list and the existing "operator not qualified" chip (`work-orders-desk.tsx:140-142`) correct it; the chip currently lacks the *who* and *why*.
- **First success:** assigning the one qualified, rested worker and seeing the order bind.
- **Teaching order:** worker card -> eligibility list -> fatigue -> daylight -> next-up indicator -> rest.
- **Safe practice:** Practice mode; assignments can be swapped without losing the worker.

## Usability risks

- **An unqualified operator binds** - prevention: the gate is enforced and the dialog only offers eligible workers; recovery: the receipt names the operator and the order can be swapped. The Boolean chip proves the engine gate exists.
- **A fatigued operator is overworked** - prevention: the fatigue gate blocks and offers rest; recovery: the worker card shows the recovery.
- **The next eligible order is skipped** - prevention: the next-up indicator explains the choice; recovery: the queue order is reportable.
- **Trust risk - the bound operator's reasons are hidden** - prevention: the binding receipt lists qualification, fatigue and daylight; recovery: the worker card is one click away.
- **An ineligible worker is dimmed without a reason** - prevention: every dimmed name carries its reason in text; recovery: the reason links to the certificate, rest or shift it names.
- **A missing fatigue value reads as rested** - prevention: "fatigue not available" and the gate treated as unknown; recovery: the worker card shows the last known value. Current code silently omits it (`workforce-panel.tsx:145-147`).

## Emotional experience and pacing

- **Before:** responsibility - the crew is depending on a good plan.
- **During:** care while balancing skills, rest and light; currently the player can see the gate outcome but cannot act on it.
- **After:** pride when the right person does the right job.
- **Peak and ending:** the peak is a perfect assignment at the edge of daylight; the ending is a rested crew at day close. Remove the feeling that workers are faceless resources - the current "worker-3" id presentation works against this.

## Juice and feedback moments

- **Assignment** (level 1): the worker chip connects to the order and the hours tick; reduced motion: chips appear joined; sound: a soft confirmation, opt-in.
- **Order binds** (level 2): the receipt stamps with the worker's name and the daylight window; reduced motion: static receipt; sound: a two-note chime, opt-in.
- **Crew day complete** (level 2): the board shows everyone rested or done; reduced motion: final board; sound: a quiet end-of-day tone, opt-in.
- Decision surfaces stay at level 1; no gamification of labour.

## Open questions

- How should fatigue be taught without making the first day feel punishing?
- Should daylight be a hard gate or a soft warning for urgent harvest work? The wire currently publishes a hard Boolean.
- Can a student override a gate with an explicit risk acknowledgement, and would that teach the right lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An unqualified or over-fatigued operator cannot bind an order.
- [ ] Only operators inside daylight hours are considered.
- [ ] The next eligible queued order is selected and skipped orders show why they wait.
- [ ] The bound operator's qualification, fatigue and daylight window are inspectable.
- [ ] An order with no eligible operator stays queued with a named reason.
- [ ] No raw worker id, skill code or JSON appears on a player surface; ids live in a details disclosure.
- [ ] Every gate reason is visible text and the default operator is never a disabled one.
- [ ] The preview shows hours, fatigue after and daylight left before confirm, and the receipt repeats them.
- [ ] A missing fatigue value says "not available", never "rested".
- [ ] A test names the gate: an exhausted or unqualified operator cannot bind and the next eligible queued order is the one that binds.
- [ ] At 360 px the dialog has no horizontal overflow and targets meet 44 px.

## Core dependencies (out of scope)

- The engine owns qualification, authority, fatigue and the daylight gate (`src/farmbench/engine/scheduler/machine-capability.ts`, `registry-work-order-activation.ts:921-936`); the UI displays the decision and never re-implements it.
- Worker stats and rosters come from the labour systems (`engine/workforce.ts`); the crew board reflects them.
- The scheduler's queue selection is engine authority (`work-orders-desk.tsx:72-90` mirrors published fields only); the UI explains the outcome.
- Publishing per-candidate gate reasons and a daylight window is a projection seam; the Boolean outcomes already on the wire (`protocol.ts:4669-4671`) are not enough for a grouped picker.
