# Compound disaster campaign - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Disaster desk is a real incident-and-recovery surface: event cards carry days active/remaining, `compound ×N` and a raw `campaignId` in the hint (`src/_astro/src/components/game/disaster-desk.tsx:86`), a RecoveryLedger shows ceiling/posted/remaining with a progress element (`:21-65`), and a ResponseRecap prints containment rate, response score, deadline day, crew cost and loss per day (`:159-224`). The new finding is that the *compound* and *campaign* concepts are one-line hints with no decomposition: `compoundFactor` and `campaignId` are typed engine values (`src/_elysia/app/src/protocol.ts:2449-2466`) but nothing draws a timeline, separates "sum of stages" from "compound amplification", or offers a lead-time playbook drawer and replant-squeeze dialog. The recap is explicitly "Advisory — no payment and no loss removed" (`disaster-desk.tsx:165-179`), so the per-stage damage ledger the prompt wants does not exist; the closest receipts are generic (`src/_astro/src/components/common/game-ui.tsx:489-490`).

## What the prompt asks for

- A campaign timeline with dated stages, hazard names and magnitude bands, not a surprise each morning.
- Overlapping hazards amplifying into one stacked loss number with its parts, separating sum of stages from compound amplification.
- Incident playbooks (scout, claim, protect, replan) that produce real actions and real costs.
- A final time-bounded replant window with seed, labour and yield consequences previewed.
- Every stage, response and loss in the journal so the season reads as a story with a receipt.
- A recap that scores the response, not just the damage.
- Campaign banner, timeline card, hazard stack, playbook drawer, squeeze dialog, damage ledger and season recap.
- Disabled playbooks that stay visible with their lead-time reason and the remaining options beside them.
- In-dialog receipts for playbook, claim, replant and accept, with stage, response, cost and compound ledger line.
- Unscheduled stages reading "not scheduled" and damage estimates marked until settled with a timestamp.
- Keyboard-navigable timeline table, text summary for the hazard stack, 360 px no overflow and 44 px targets.
- Brief Manual forms and AI-cockpit views with active stages, magnitudes, compound inputs and playbook results.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a generic ledger, incident row or claim form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Campaign timeline with stage dates/bands | no | no | no | `disaster-desk.tsx:86` hint only; `src/_astro/src/components/game/work-window-strip.tsx:15-70` is a phenology strip, not a campaign timeline. |
| Compound factor visible | partial | partial | partial | `disaster-desk.tsx:86` `compound ×N` in the hint; engine value typed `compoundFactor?` (`protocol.ts:2449-2466`). |
| Sum of stages vs amplification | no | no | no | No decomposition anywhere; `disaster-desk.tsx:21-65` is a single ceiling/posted ledger. |
| Damage ledger with per-stage/per-field loss | no | no | no | `disaster-desk.tsx:159-224` is an advisory recap with "no payment and no loss removed"; `src/_astro/src/game/insurance-plan.ts:48-57` has causes, not losses. |
| Incident playbook actions | partial | partial | partial | `src/_astro/src/components/game/security-desk.tsx:255-275` option buttons with cost; `src/_astro/src/game/action-catalog.ts:1548-1558` `respond-incident`, `:1560-1567` `protect-flood-assets`. |
| Playbook cost, crew, lead time | partial | partial | partial | `security-desk.tsx:214-219,222-229` deadline, money/day at risk, response %; `:241-245` "escalated · responses priced late"; no lead-time reason on a disabled option. |
| Claim / filing status | yes | partial | partial | `disaster-desk.tsx:91-152` filed acres, cap, notice deadline, documents filed/missing, claim on file; `src/_astro/src/components/game/insurance-claim-wizard.tsx:19-202`. |
| Replant squeeze with countdown | no | no | no | No squeeze dialog; `insurance-claim-wizard.tsx:174-183` has a bounded acres input, not seed rate or window. |
| Recovery ledger honesty | yes | partial | partial | `disaster-desk.tsx:21-65` ceiling/posted/remaining + `<progress aria-label>`; `NotPublished` reason when no acres (`:139-143`). |
| Response score / recap | partial | partial | partial | `disaster-desk.tsx:165-224` containment %, `Response score N/100`, deadline/crew cost/loss per day, raw action lists; advisory, no dollars removed. |
| Disabled option with visible reason | no | n/a | n/a | Disaster cards have no disabled buttons; the pattern exists elsewhere (`field-desk.tsx:1688-1689`, `crop-desk.tsx:2341-2342` `disabled={!action.available} title={action.reason}`). |
| In-dialog receipt with stage/response/cost | no | no | no | Generic `Tool receipt` (`game-ui.tsx:489-490,543-568`); `preview-ticket.tsx:141-194` has no campaign rows. |
| Empty / unavailable states | yes | partial | n/a | `disaster-desk.tsx:245-249` "No open disasters", `:289-302` Not published card; `insurance-claim-wizard.tsx:121-125` "No insurance policy is on file." |
| Estimate vs settled damage | partial | partial | partial | `PreviewPanel state="estimate"` in `insurance-claim-wizard.tsx:93-101`; `preview-ticket.tsx:126-137` `(estimate)`/`~`; no per-stage settled timestamp. |
| Raw ids / enabling tools on player copy | partial | partial | partial | `disaster-desk.tsx:86` raw campaignId, `:239-241,268-283` `via {enablingTool}`; `:187,205-213` `font-mono` document/incident ids. |
| Accessibility | partial | n/a | n/a | `disaster-desk.tsx:13,37,96` tabular figures; `:48-53,111-116` labelled progress; `day-recap-dialog.tsx:266,283-286` dialog has no Escape handler; buttons 24–36 px (`button.tsx:21-31`). |
| Season recap scores the response | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather rows; `:379-385` failure codes; no campaign chapter. |

## Gaps

- **A hint where a timeline should be.** `disaster-desk.tsx:86` carries days active, days remaining, `compound ×N` and `campaign {campaignId}` in one string; there are no stage rows with date bands, magnitude bands or upcoming/active/past chips.
- **The compound number is undecomposed.** `compoundFactor` is typed on the event (`protocol.ts:2449-2466`) but rendered as a multiplier in a hint (`disaster-desk.tsx:86`). No view separates "sum of stages" from "compound amplification", so the prompt's central learning goal cannot be met.
- **No damage ledger.** The desk's ResponseRecap says the score "never mints cash and never erases an unmitigated loss" (`disaster-desk.tsx:218-221`), which is honest, but there is no per-stage/per-field loss with a source line into the journal. `insurance-plan.ts:48-57` lists causes only.
- **Playbooks have no lead-time drawer.** `security-desk.tsx:255-275` shows incident option buttons with cost; there is no protection estimate, crew requirement, duration, or a disabled "too late" option with its reason and the remaining options beside it. No disabled-with-reason pattern exists on disaster cards.
- **No replant squeeze.** `insurance-claim-wizard.tsx:174-183` bounds acres with `min=0` but there is no seed-rate stepper, normal-rate default, countdown, keep-versus-replant comparison or window-close receipt.
- **No window-aware resettlement.** `action-catalog.ts:1548-1567` has respond/protect actions; nothing settles when a stage lands or reopens.
- **Raw copy.** `disaster-desk.tsx:86` prints `campaignId`, `:239-241,268-283` print `enablingTool` strings, and `:205-213` prints raw `actionsTaken`/`remainingActions`. The Play inbox shows raw `entry.code` and a "Raw data" `pre` (`src/_astro/src/components/play/inbox-card.tsx:126,142-150`).
- **No generic receipt fit.** The tool receipt prints raw call name and code (`game-ui.tsx:489-490,543-568`), so a playbook, claim or replant cannot produce the stage/response/cost receipt the prompt asks for.
- **Accessibility.** `day-recap-dialog.tsx:283-286` has no Escape handler, and the disaster cards' buttons are 24–36 px (`button.tsx:21-31`), below 44 px.

## Proposed UX

- **Add a campaign banner and timeline inside the Weather strip / Disaster desk**, not a new desk. An amber-toned banner names the campaign, next stage and a calm countdown; a four-row table (wind, hail, flood, squeeze) gives each stage a date band, magnitude band and state chip. Provide a real `<table>` with caption and `scope` columns so it stays readable at 360 px.
- **Hazard stack with a text twin.** One horizontal bar split by hazard with a name and icon in every segment, ending in a compound total. A tooltip or expander separates `Sum of stages: $X` from `Compound amplification: +$Y`, with the engine's factor shown as context, not as a client calculation. Add a text summary as the stack's accessible description.
- **Playbook drawer.** Reuse the incident options in `security-desk.tsx:255-275` as rows: what it protects, cost, crew, lead time, protection estimate (range) and a `now` state. A too-late playbook stays in the drawer, disabled, with `Needs 2 days' lead time — hail lands tomorrow`, and the remaining options sit beside it. Reuse the disabled-with-reason pattern from `field-desk.tsx:1688-1689`.
- **Claim path.** Reuse `insurance-claim-wizard.tsx` with a preview showing policy, acreage and an estimate, and track status in the inbox (`journal-panel.tsx:39,99-109`); a denied claim keeps its line and reason.
- **Replant squeeze dialog.** Reuse `ActionDialog`'s stages (`action-dialog.tsx:115,477,1043-1108`): preselect the field from the ledger, crop picker, seed-rate stepper with unit and the field's normal rate as default, a read-only countdown clock, and a keep-versus-replant block with seed, labour, window and expected stand (estimate). Accept gets a one-line record too.
- **In-dialog receipts.** Playbook, claim, replant and accept end on a receipt inside the dialog with stage, response, cost and the compound ledger line, plus "Do another" / "Done"; the squeeze dialog never closes into a toast.
- **Damage ledger.** Per stage and field, with an estimate band and timestamp until settled, then the final figure with the estimate kept for comparison and a source line into the journal.
- **Recap chapter.** Stage-by-stage damage, response taken, score and outcome; the lesson is the response, not only the loss.
- **Primary flow:** Weather strip banner → timeline → stage detail → playbook → confirm → watch the stage land → ledger updates → squeeze decision → receipt → recap.

## Data and server needs

- Project a typed campaign view with `campaignId`, `stages[{kind, dateBand, magnitudeBand, state, affectedFields, damageEstimate, damageSettled, settledAt}]`, `sumOfStages`, `compoundAmplification` and `compoundFactor`; today only `compoundFactor?` and `campaignId?` reach the event card (`protocol.ts:2449-2466`). Engine owns scheduling and magnitudes (out of scope).
- Project playbook options with `protects`, `costCents`, `crew`, `leadTimeDays`, `protectionRange`, `tooLateReason` and `remainingOptions`; `DeskViews.incidents.remainingActionOptions` already carries id/label/cost (`protocol.ts:2752-2776`).
- Project a replant quote: `field`, `cropOptions`, `seedRate` with unit and normal default, `labourHours`, `fuelCostCents`, `windowClosesDay`, `expectedStand`, `basis`. Keep numeric keys unit-bearing through `previewDetails` (`preview-details.ts:20-64`, caps at `:4-8`).
- Project a damage ledger record with estimate/settled state and timestamp; keep it inside the 14-field record cap (`records.ts:167,216-232`) or as its own typed view.
- Add a decision record (playbook/claim/replant/accept) with response score so the recap can compare; seed keys stay redacted (`preview-details.ts:8,30`).
- Translate `enablingTool` and `campaignId` into words at the projection boundary; keep raw values in technical detail only.
- Redaction: disaster and claim data are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45`.

## Accessibility

- Keyboard path: banner → timeline table → stage → playbook drawer → dialog → receipt, with `useFocusTrap` (`use-focus-trap.ts:7-59`) restoring focus to the stage row. Give `day-recap-dialog.tsx:283-286` an Escape handler as the season recap already has (`season-recap.tsx:117-123`).
- Names match visible content: hazard colours always pair with names and icons; the stack has a text summary; timeline rows read their stage, date band and state.
- Damage and cost use tabular figures with units and ranges marked as ranges (`disaster-desk.tsx:13,37,96`); estimates carry a timestamp and a distinct label.
- Reduced motion: the stack settles without sweeping and the banner does not pulse; `global.css:216-236` disables keyframe classes.
- Plain copy with first-use tooltips for compound, band and squeeze; replace raw `campaignId` and `enablingTool` strings in player copy.
- 360 px: the timeline table stacks stage/date/state per row with no horizontal overflow; playbook and squeeze rows are ≥44 px (current buttons are 24–36 px, `button.tsx:21-31`).
- Axe: not run in this static pass. Check the table caption/headers, the stack's text description, disabled-playbook reasons in text and the squeeze dialog's labelled controls.

## Player mental model and learnability

- **Prerequisites:** storms damage crops; a response takes time and money; overlapping hazards are worse than one alone.
- **Likely misconception:** "Each hazard is separate, so I only need to survive the biggest." The stack shows a total larger than the parts and names the amplification.
- **First success:** opening the timeline and correctly naming which stage is next, then running one cheap playbook.
- **Teaching order:** banner → timeline → stage detail → one playbook → damage ledger → compound view → squeeze.
- **Safe practice:** Practice mode with a scripted campaign and cheap responses; the squeeze can be accepted without penalty in practice.

## Usability risks

- **The compound total looks like a sum** - prevention: separate the two lines in a tooltip and list each contribution in the ledger; recovery: the recap repeats both figures.
- **A playbook assumed to prevent all damage** - prevention: show a protection estimate range and a too-late reason; recovery: the ledger shows actual damage beside it.
- **The squeeze missed under event noise** - prevention: one countdown and one alert on the card; recovery: the dialog stays reachable after the window with the outcome.
- **Trust risk — a damage number that changes after the fact** - prevention: mark posts as estimates with a timestamp, then show the settled figure (`insurance-claim-wizard.tsx:93-101` has the estimate chip pattern); recovery: the ledger keeps both.
- **A playbook disabled with no visible reason** - prevention: keep a too-late option in the drawer with its lead-time reason and remaining options (`disaster-desk.tsx` has no disabled buttons today); recovery: the next stage's options are listed.
- **An unscheduled stage shown as zero damage** - prevention: render `not scheduled`, not a 0 loss; recovery: the timeline marks the stage and the campaign continues.
- **A claim denied silently** - prevention: keep the denial and reason in the inbox (`journal-panel.tsx:654-656` is the empty pattern); recovery: the claim card links to the next valid action.

## Emotional experience and pacing

- **Before:** tense, cinematic readiness as the banner appears.
- **During:** focused triage — which field, which playbook, which can wait.
- **After:** exhaustion with a clear ledger, or relief if the response held.
- **Peak and ending:** the squeeze decision is the peak; the recap is the ending. Remove helplessness — there is always at least one meaningful action, even after a missed window.

## Juice and feedback moments

- **Campaign banner arrives** (level 2): the banner settles with the first stage date and a low weather tone; reduced motion: static banner; sound: distant thunder, opt-in.
- **Stage lands** (level 3, earned): the timeline row flips to past, the ledger posts and the stack grows by one segment; reduced motion: rows and numbers update in place; sound: one weather hit, opt-in.
- **Squeeze resolved** (level 3): the choice closes the card and the field settles to its final stand; reduced motion: final state; sound: one engine pass, opt-in.
- **Claim denied** (level 1): a plain inbox card with the reason and next action; reduced motion: unchanged; sound: none.

## Open questions

- Is four stages readable in one timeline, or does the campaign need chapters?
- Should the compound factor be a number, a multiplier, or only the visual stack for a student?
- How punishing should a missed squeeze be before it stops being teachable?
- Does the advisory response score conflict with the prompt's request to "score the response", and how should both be shown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name, a raw campaign id or an enabling tool string.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The timeline shows all scheduled stages, dates and magnitude bands; unscheduled stages read `not scheduled`.
- [ ] The damage view separates sum of stages from compound amplification and keeps each contribution in the ledger.
- [ ] Each playbook shows cost, crew, lead time and a protection estimate before commit; a too-late option states its reason.
- [ ] The squeeze previews seed, labour, window and expected stand, with a bounded unit-labelled seed rate defaulted to normal.
- [ ] Playbook, claim, replant and accept end in an in-dialog receipt with stage, response, cost and compound ledger line.
- [ ] Damage estimates are marked with a timestamp until settled; a denied claim keeps its reason.
- [ ] At 360 px the timeline table has no horizontal overflow, rows are 44 px, axe is serious/critical clean, and the stack has a text summary.
- [ ] A test names the behaviour: the compound view separates sum of stages from amplification, and a replant receipt keeps the window countdown outcome.

## Core dependencies (out of scope)

- Campaign scheduling, stage magnitudes, the compound factor and replant economics are engine authority (`src/_elysia/app/src/protocol.ts:2449-2466`; engine generation under `src/farmbench`).
- Event and weather generation decide when a stage lands; the UI attributes and explains.
- Claims and settlement remain engine processes; the UI tracks status rather than deciding it.
- Any damage or compound value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
