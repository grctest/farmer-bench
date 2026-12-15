# Union representative - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-15-union-representative.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the $50 one-night union consult exists with a dedicated tool, a reply card and no fake standing bar, but there is no labour plan, no wage-band surface, no representation section in the crew panel, and the supposedly advisory reply actually blocks payroll when it is stale or low-confidence.

## What the prompt asks for

- Consult a union rep for wage and working-condition advice, cheaply and quickly.
- Make the one-day lag useful: engage close to a hiring or pay decision, but not after it.
- Keep advice and action separate: the rep does not set wages.
- Be honest about standing: standing-neutral unless a real effect exists.
- Keep the consultation observable, cancellable and billed once.
- Guided Farm: a crew-panel "Ask the union rep" verb, a labour plan with wage bands and condition toggles, a one-night pending chip and a reply card whose suggestion is never auto-applied.
- Manual: the consultation form, wage/condition form and professional-fee ledger line.
- AI cockpit: the labour check, the cheap consult, the one-night wait and the term decision, with a decision line "advice only, no term changed".

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, form or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| "Ask the union rep" from the crew panel | no | partial | partial | `consult_union_rep` is a dedicated tool (`registry/consultation.ts:337-392`), but it surfaces as a generic specialist action (`action-catalog.ts:2657-2688`); the crew panel has no rep verb (`people-desk.tsx:995-1070`). |
| $50 fee and one-night lag visible | partial | partial | partial | `SPECIALISTS.union_rep` is $50/1 day (`consultation.ts:76-83`), described at `registry/consultation.ts:357`; the fee appears on the reply card only after booking (`info-desk.tsx:304-309`). |
| Labour plan with wage bands and condition toggles | no | no | no | No labour-plan component exists. Wage bands live in the catalog (`catalog/labour.ts:29-48`) and are validated only at hire (`labor.ts:440-490`); the crew card shows the current hourly wage (`crew-plan.ts:221-260`; `people-desk.tsx:1105-1114`). |
| Pending consult chip with one-night countdown | partial | partial | partial | The generic reply card shows "reply in 1 day" (`info-desk.tsx:268-277`), in the Info desk inbox, not in the crew panel. |
| Reply card with "Apply to labour plan" (never automatic) | partial | partial | no | The generic card offers "Act on this" for the enabling tool (`info-desk.tsx:347-365`); there is no labour plan to apply to. |
| Advice-only rule | partial | partial | partial | Advice never changes a wage directly, but `pay_payroll` refuses when the latest union advice is stale or below 0.6 (`labor-payroll.ts:51-60`; `consultation.ts:1308-1333`) - an advisory reply acting as a payroll block. |
| Standing-neutral stated honestly | partial | partial | no | `union_rep` has no `COUNTERPARTY` key (`reputation.ts:17-44`), so no record or bar appears - but no panel says "standing-neutral" either. |
| Brief composer with counter and examples | no | partial | partial | The brief is a plain string (`registry/consultation.ts:348-354`), rendered in the generic dialog (`action-catalog.ts:2676-2683`); the 12-character minimum is server-side (`consultation.ts:102-103,414-416`). |
| Role picker by name and current wage | no | partial | no | `hire_worker` takes a free `role` string (`labor.ts:344-350`); there is no role picker tied to a wage band. |
| Wage bounded by the published band | no | partial | no | The band is enforced at hire (`labor.ts:440-490`); the only later wage change is a percentage raise inside `pay_bonus` (`labor.ts:1950-2040`), not a band-bounded stepper. |
| Duplicate/out-of-scope/no-cash handled | partial | partial | partial | The engine returns distinct codes (`consultation.ts:376-428,476-478`); the generic form shows the code through the error path, without specialist-specific copy. |
| In-dialog receipts | no | no | no | No consult receipt or payroll-change receipt component exists; the payroll board and ledger are the only records (`people-desk.tsx:995-1070`; `integrity-desk.tsx:456`). |
| AI decision line "advice only, no term changed" | no | no | no | The trace humanizes tool names only (`decision-trace-panel.tsx:44-60`); `consult_union_rep` and `manage_consultation` map to no domain (`decision-trace.ts:1-20`). |

## Gaps

- The crew panel has no "Representation" section, no rep standing and no link to a labour plan (`people-desk.tsx:995-1070`).
- The one-night consult is buried in the Info desk inbox, away from the wage decision it informs (`info-desk.tsx:1797-1815`).
- The payroll block turns advice into authority: a stale or cautious reply can stop `pay_payroll` entirely (`labor-payroll.ts:51-60`; `consultation.ts:1308-1333`), which contradicts the prompt's "the rep does not set wages" and the UI never explains the hold.
- Only union-rep advice gets an expired alert, so the asymmetry is deliberate but undocumented in the UI (`consultation.ts:1516-1534`).
- There is no labour plan: wage bands, condition toggles, before/after payroll and retention notes have no surface.
- A missing wage value becomes $0/hr, because `crew-plan.ts:249-250` defaults to 0 and `people-desk.tsx:1112-1114` prints it as money for everyone except the owner.
- The role at hire is a free-text string (`labor.ts:344-350`), so a typo discovers the valid list only through an error.
- `consult_union_rep` and `manage_consultation action=request` are two forms for the same product (`registry/consultation.ts:32-34,337-392`), with no signposting.
- The brief is silently truncated to 500 characters when stored (`consultation.ts:512`), and no 4000-character maximum is enforced, so a long account of a crew grievance loses detail the reply never mentions.
- No receipt states the $50 fee, "replies tonight" and "advice only"; no payroll receipt states old -> new and the per-day delta.
- The budget counters on the alert are dropped by the reply card (`consultation.ts:1447-1460` versus `info-desk.tsx:153-172`).

## Proposed UX

- **Crew panel -> Representation.** A compact section: "Union representative · standing-neutral · $50 · replies tomorrow", a "Labour plan" link and an "Ask the rep" button. No fake reputation bar.
- **Labour plan card.** A wage-band table per role with numeric values and a text summary, condition toggles with their daily cost, and a before/after payroll line. The current wage is a row, never a heat map.
- **Consult composer.** Role picker by name and current wage, the condition in question, a brief with a live counter and an example, and the reply night beside Submit.
- **Pending chip.** "Replies tonight" as text in the chip's accessible name, with the decision's closing date next to it.
- **Same-day warning.** "The rep replies tomorrow - this decision closes today. Decide now or delay it." with both buttons.
- **Reply card.** A plain recommendation, the trade-off in the same units as the plan ("+$2/hr costs $96/day, may improve retention"), confidence, and "Open labour plan" instead of an auto-apply button. An advice-only banner sits above it.
- **Wage change sheet.** The deal before Confirm as one block: wage band, new rate, payroll delta per day, retention note. A receipt afterwards: old -> new, delta per day, crew affected.
- **Payroll hold.** If the union block is to stay, show it on the payroll board as "Union advice needs refresh before payroll" with the consult id and the rebook action - not a bare error.

## Data and server needs

- Add a labour-desk projection with wage bands (`catalog/labour.ts:29-48`), current wages, condition costs, payroll delta and the latest union advice (`consultation.ts:1262-1299`).
- Expose the union advice and its block consistently: either the advice is advisory and `pay_payroll` stops refusing (`labor-payroll.ts:51-60`), or the block is surfaced as a first-class state with its remedy (`consultation.ts:1308-1333`).
- Extend `ConsultationAlert` (`consultation.ts:1394-1434`) with `bias`, `accuracy`, `adviceOnly` and `replyKind`.
- Publish a before/after payroll estimate from the labour system instead of recomputing wages in the UI.
- Return structured wage-band validation (min, max, band key) so the hire form can render a stepper (`labor.ts:440-490`).
- Fix the missing-wage default: `crew-plan.ts:249-250` should keep `undefined` so the UI can print "not published".
- Deduplicate the two booking tools in the action catalog, or label the alias as the same product (`registry/consultation.ts:32-34,337-392`).

## Accessibility

- Wage bands are a table with numeric values and a text summary, not a colour heat map.
- The one-night countdown is text ("Replies tonight"), and it is in the consult chip's accessible name.
- Money in dollars; wages per day or hour with units.
- Reply arrival is announced in a live region.
- Reduced motion removes rep-walk animations; the advice text remains.
- At 360 px wage bands become stacked rows per role with no horizontal overflow, and condition toggles keep 44 px targets.
- Axe is clean for serious/critical, toggle labels match visible text, and the brief box shows a character count and an example.

## Player mental model and learnability

- **Prerequisites:** the student has hired a worker and can see wages and conditions in the crew panel (`people-desk.tsx:1105-1114`).
- **Likely misconception:** "the union rep sets the wage." The reply is advice only; the labour plan is where the player applies a change.
- **First success:** ask the rep once with a short brief, read the recommendation, then make or decline a wage change in the labour plan.
- **Teaching order:** the pending wage decision, the cheap fast consult, the wage-band comparison, then the player's own decision.
- **Safe practice:** the wage-band table is a preview; payroll changes only after a confirmed change.

## Usability risks

- **Missing a same-day decision while waiting for the reply** - prevention: the labour card warns when the decision closes before the reply; recovery: decide now or delay, both explicit.
- **Assuming advice changed the wage** - prevention: the reply carries an advice-only banner; recovery: the labour plan records who changed what.
- **Trust risk: an advisory reply blocking payroll** - prevention: the payroll board names the union hold and its remedy; recovery: one click rebooks or opens the consult (`labor-payroll.ts:51-60`).
- **Misreading a wage band as a recommendation** - prevention: bands are a table with numeric values and text, not a heat map; recovery: the reply's trade-off line grounds the choice.
- **A missing wage-band value shown as $0/day** - prevention: an unpublished band reads "not published" (`crew-plan.ts:249-250`); recovery: the reply remains the guidance and the plan says the band is unknown.
- **A disabled Apply with no reason** - prevention: the change button names what blocks it (reply pending, payroll cap, unchanged value) beside the control; recovery: the plan links to the fix.

## Emotional experience and pacing

- **Before:** a people decision - wages and working conditions feel weightier than a purchase.
- **During:** quick, low-stakes deliberation - one night and $50 to hear the crew's side.
- **After:** ownership of the decision, whichever way it goes.
- **Peak and ending:** the reply's trade-off line is the peak; the payroll change or recorded no-change is the ending. Remove the feeling that the rep makes the decision for you.

## Juice and feedback moments

- **Reply ready** (Guided Farm 2 / Manual 1 / AI 0): the consult chip flips to ready with a live-region notice; reduced motion: static chip; sound: soft bell, opt-in.
- **Wage change applied** (Guided Farm 2 / Manual 1 / AI 0): the payroll estimate updates and the journal records the change; reduced motion: final numbers; sound: pencil scratch, opt-in.
- **Same-day warning** (Guided Farm 1 / Manual 1 / AI 0): the card shows "replies tomorrow" against the closing date; reduced motion: same; sound: none.

## Open questions

- Do students understand why a one-night professional is cheaper than a vet or lawyer?
- Is the labour plan's before/after payroll estimate enough to make the wage decision legible?
- Should the rep ever have a real standing effect, or is neutrality the honest default?

## Acceptance criteria

- [ ] A student can consult the rep, read the advice and then make or decline a wage change.
- [ ] The advice alone changes no wage or condition.
- [ ] The $50 fee posts once and the one-night lag is visible.
- [ ] Applying a change shows cost before confirmation and updates payroll once.
- [ ] The rep's standing effect is stated honestly.
- [ ] Out-of-scope, duplicate and no-cash paths are specific and charge nothing wrongly.
- [ ] The pending consult and its reply night are inspectable.
- [ ] The consult and payroll-change receipts stay in-dialog, and the reply alone never changes a wage.
- [ ] The brief is bounded with a counter, the role is a picker named by visible state, and the wage is bounded by the band with the payroll delta shown before Confirm.
- [ ] A missing wage-band value reads "not published", never $0.
- [ ] If union advice blocks payroll, the block and its remedy are visible on the payroll board.
- [ ] At 360 px there is no overflow, targets meet 44 px, the flow is keyboard-complete with Escape and focus return, and axe is clean for serious/critical.
- [ ] A test names the advice-only rule and the fee-posts-once rule.

## Core dependencies (out of scope)

- The full labour system, retention model and how advice affects decisions are engine-owned. The UX surfaces the numbers that exist.
- Whether a union relationship should carry standing or bargaining consequences is a core design question; the UI does not invent them.
- Whether union advice should gate payroll is a core rule; the UI must reflect whatever rule ships, but the current gate contradicts the advice-only framing.
- Worker home life and off-duty stories are explicitly out of scope.
