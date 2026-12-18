# Union representative - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-15-union-representative.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported. The $50, one-night union consult exists as a real engine product (`SPECIALISTS.union_rep`, `src/farmbench/engine/consultation.ts:77-84`) with a dedicated booking tool, a reply card and an expired-reply alert, but the player-facing bundle the prompt describes is still absent: there is no crew-panel Representation section, no "Ask the union rep" verb, no labour plan with wage bands or condition toggles, and no before/after payroll preview. The consult lives in the Info desk inbox, away from the wage decision it informs, and the supposedly advisory reply still blocks `pay_payroll` when it is stale or cautious (`src/farmbench/tools/registry/labor-payroll.ts:51-62`; `src/farmbench/engine/consultation.ts:1293-1318`) while the payroll board shows no union hold (`src/_astro/src/components/game/people-desk.tsx:994-1166`). No previously reported gap has been fixed this run; what is newly observable is narrower: the reply card still carries a dead "Reply kind" row that always reads "advice or procedure: not published" (`src/_astro/src/components/game/info-desk.tsx:321-322`), the direct tool description still books the same consult as `manage_consultation request` (`src/farmbench/tools/registry/consultation.ts:376-377`), the payroll deadline projection still carries an `enablingTool` the board drops (`src/_astro/src/game/crew-plan.ts:744-780` versus `src/_astro/src/components/game/people-desk.tsx:994-1166`), and the only post-hire wage lever, `pay_bonus`, can raise a wage past the published band because `raiseEffect` applies a percentage with no band clamp (`src/farmbench/tools/registry/labor.ts:1990-2010`; `src/farmbench/engine/task-assignments.ts:606-623`).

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
| "Ask the union rep" from the crew panel | no | partial | partial | `consult_union_rep` is a dedicated tool (`src/farmbench/tools/registry/consultation.ts:358-412`), but it surfaces only through the generic specialist list in the action catalog (`src/_astro/src/game/action-catalog.ts:2694-2717`); the crew panel has no rep verb (`src/_astro/src/components/game/people-desk.tsx:1537-1590`). |
| $50 fee and one-night lag visible | partial | partial | partial | `SPECIALISTS.union_rep` is 5,000c / 1 day (`src/farmbench/engine/consultation.ts:77-84`); the reply card prints the fee only after booking, as "charged at request" (`src/_astro/src/components/game/info-desk.tsx:303-310`), and the lag as reply-in-N-days (`info-desk.tsx:269-278`). |
| Labour plan with wage bands and condition toggles | no | no | no | No labour-plan component exists anywhere in `src/_astro/src`; wage bands are catalog data (`src/farmbench/catalog/labour.ts:26-49`) enforced only when hiring (`src/farmbench/tools/registry/labor.ts:434-486`). |
| Pending consult chip with one-night countdown | partial | partial | partial | The generic reply card shows "reply in 1 day (day N)" and an "awaiting reply" badge (`src/_astro/src/components/game/info-desk.tsx:269-298`), but inside the Info desk inbox (`info-desk.tsx:1793-1818`), not beside the wage decision. |
| Reply card with "Apply to labour plan" (never automatic) | partial | partial | no | The generic card offers "Act on this" for the enabling tool (`src/_astro/src/components/game/info-desk.tsx:348-366`); there is no labour plan to apply to. |
| Advice-only rule | partial | partial | partial | Advice never edits a wage directly, but `pay_payroll` refuses with `ADVICE_EXPIRED` or `BELOW_ACTION_THRESHOLD` from the latest union reply (`src/farmbench/tools/registry/labor-payroll.ts:51-62`; `src/farmbench/engine/consultation.ts:1293-1318`). |
| Standing-neutral stated honestly | partial | partial | no | `COUNTERPARTY` has no union key (`src/farmbench/engine/reputation.ts:15-40`), so no record or bar appears, but no panel says "standing-neutral" either. |
| Brief composer with counter and examples | no | partial | partial | The brief is a plain string (`src/farmbench/tools/registry/consultation.ts:40-56`); the generic form renders it, the 12-character minimum is engine-side (`src/farmbench/engine/consultation.ts:105,412-415`), and there is no counter, example or 4,000-character maximum. |
| Role picker by name and current wage | no | partial | no | `hire_worker` takes a free `role` string validated against five literals (`src/farmbench/tools/registry/labor.ts:342-356`); there is no role picker tied to a wage band. |
| Wage bounded by the published band | no | partial | no | The band is enforced at hire (`src/farmbench/tools/registry/labor.ts:434-486`); the only later wage change is a 0-100% raise inside `pay_bonus` (`labor.ts:1938-2010`) that is not band-bounded (`src/farmbench/engine/task-assignments.ts:606-623`). |
| Duplicate/out-of-scope/no-cash handled | partial | partial | partial | The engine returns distinct codes (`src/farmbench/engine/consultation.ts:375-398,417-477`), but the generic form shows the code through the shared error path without specialist-specific copy. |
| In-dialog receipts | no | no | no | No consult receipt or payroll-change receipt component exists; the payroll board and ledger are the only records (`src/_astro/src/components/game/people-desk.tsx:994-1166`). |
| AI decision line "advice only, no term changed" | no | no | no | The decision trace maps known tool prefixes to domains only (`src/_astro/src/game/decision-trace.ts:5-21`), and neither `consult_union_rep` nor `manage_consultation` appears there; the panel humanizes the tool name (`src/_astro/src/components/game/decision-trace-panel.tsx:48-57,150`). |

## Gaps

- No crew-panel "Representation" section, rep standing line, "Ask the rep" button or link to a labour plan anywhere in `people-desk.tsx` (`src/_astro/src/components/game/people-desk.tsx:1537-1590`).
- The one-night consult is buried in the Info desk inbox, away from the wage decision it informs (`src/_astro/src/components/game/info-desk.tsx:1793-1818`).
- The payroll block turns advice into authority: a stale or cautious reply stops `pay_payroll` entirely (`src/farmbench/tools/registry/labor-payroll.ts:51-62`; `src/farmbench/engine/consultation.ts:1293-1318`), and the UI never explains the hold.
- The payroll board has no union-hold row even though the payroll deadline projection already carries an `enablingTool` that the board drops (`src/_astro/src/game/crew-plan.ts:744-780` versus `src/_astro/src/components/game/people-desk.tsx:994-1166`).
- Only union-rep advice gets an expired alert, so the asymmetry is deliberate but undocumented in the UI (`src/farmbench/engine/consultation.ts:1501-1519`).
- There is no labour plan: wage bands, condition toggles, before/after payroll and retention notes have no surface.
- A missing wage value becomes $0/hr, because the payroll row defaults to 0 (`src/_astro/src/game/crew-plan.ts:712-714`) and the board prints it as money for everyone except the owner (`src/_astro/src/components/game/people-desk.tsx:1110-1114`).
- The role at hire is a free-text string (`src/farmbench/tools/registry/labor.ts:342-356`), so a typo discovers the valid list only through an error.
- `consult_union_rep` and `manage_consultation action=request` remain two forms for the same product (`src/farmbench/tools/registry/consultation.ts:32-34,358-412`); the direct tool's description names the equivalence (`consultation.ts:376-377`) but no player surface signposts it.
- The brief is silently truncated to 500 characters when stored (`src/farmbench/engine/consultation.ts:511`), and no maximum is enforced by the schema (`src/farmbench/tools/registry/consultation.ts:40-56`), so a long grievance loses detail the reply never mentions.
- No receipt states the $50 fee, "replies tonight" and "advice only"; no payroll receipt states old -> new and the per-day delta.
- The budget counters the alert publishes (`used`, `max`, `perSpecialist`, `maxPerSpecialist`, `lifetimeUsed`: `src/farmbench/engine/consultation.ts:1398-1405,1432-1446`) are dropped by the reply card's view model (`src/_astro/src/components/game/info-desk.tsx:154-172,175-230`).
- The reply card's "Reply kind" row is permanently unpublished ("advice or procedure: not published"), a dead field on a player surface (`src/_astro/src/components/game/info-desk.tsx:321-322`).
- The hire hint tells the player to "Check the wage band first" (`src/_astro/src/game/hints.ts:27-28`), but no wage-band surface exists to check.
- (new) The one wage-change path after hiring, `pay_bonus` with `raisePct`, can push a worker above the published band because `raiseEffect` applies the percentage without consulting `wage_bands` (`src/farmbench/tools/registry/labor.ts:1990-2010`; `src/farmbench/engine/task-assignments.ts:606-623`), so the band the hire form enforces is not the band the farm lives under.

## Proposed UX

- **Crew panel -> Representation.** A compact section: "Union representative · standing-neutral · $50 · replies tomorrow", a "Labour plan" link and an "Ask the rep" button. No fake reputation bar.
- **Labour plan card.** A wage-band table per role with numeric values and a text summary, condition toggles with their daily cost, and a before/after payroll line. The current wage is a row, never a heat map.
- **Consult composer.** Role picker by name and current wage, the condition in question, a brief with a live counter, an example and a visible maximum, and the reply night beside Submit.
- **Pending chip.** "Replies tonight" as text in the chip's accessible name, with the decision's closing date next to it.
- **Same-day warning.** "The rep replies tomorrow - this decision closes today. Decide now or delay it." with both buttons.
- **Reply card.** A plain recommendation, the trade-off in the same units as the plan ("+$2/hr costs $96/day, may improve retention"), confidence, and "Open labour plan" instead of an auto-apply button. An advice-only banner sits above it.
- **Wage change sheet.** The deal before Confirm as one block: wage band, new rate, payroll delta per day, retention note. A receipt afterwards: old -> new, delta per day, crew affected.
- **Payroll hold.** If the union block is to stay, show it on the payroll board as "Union advice needs refresh before payroll" with the consult id and the rebook action - not a bare error.

## Data and server needs

- Add a labour-desk projection with wage bands (`src/farmbench/catalog/labour.ts:26-49`), current wages, condition costs, payroll delta and the latest union advice (`src/farmbench/engine/consultation.ts:1247-1284`).
- Expose the union advice and its block consistently: either the advice is advisory and `pay_payroll` stops refusing (`src/farmbench/tools/registry/labor-payroll.ts:51-62`), or the block is surfaced as a first-class state with its remedy (`src/farmbench/engine/consultation.ts:1293-1318`).
- Extend `ConsultationAlert` (`src/farmbench/engine/consultation.ts:1380-1419`) with `bias`, `accuracy`, `adviceOnly` and `replyKind`.
- Publish a before/after payroll estimate from the labour system instead of recomputing wages in the UI.
- Return structured wage-band validation (min, max, band key) so the hire form can render a stepper (`src/farmbench/tools/registry/labor.ts:434-486`), and apply the same band to `pay_bonus` raises (`src/farmbench/engine/task-assignments.ts:606-623`).
- Fix the missing-wage default: `src/_astro/src/game/crew-plan.ts:712-714` should keep `undefined` so the UI can print "not published".
- Deduplicate the two booking tools in the action catalog, or label the alias as the same product (`src/farmbench/tools/registry/consultation.ts:32-34,358-412`).

## Accessibility

- Wage bands are a table with numeric values and a text summary, not a colour heat map.
- The one-night countdown is text ("Replies tonight"), and it is in the consult chip's accessible name.
- Money in dollars; wages per day or hour with units.
- Reply arrival is announced in a live region.
- Reduced motion removes rep-walk animations; the advice text remains.
- At 360 px wage bands become stacked rows per role with no horizontal overflow, and condition toggles keep 44 px targets.
- Axe is clean for serious/critical, toggle labels match visible text, and the brief box shows a character count and an example.

## Player mental model and learnability

- **Prerequisites:** the student has hired a worker and can see wages and conditions in the crew panel (`src/_astro/src/components/game/people-desk.tsx:1110-1114`).
- **Likely misconception:** "the union rep sets the wage." The reply is advice only; the labour plan is where the player applies a change.
- **First success:** ask the rep once with a short brief, read the recommendation, then make or decline a wage change in the labour plan.
- **Teaching order:** the pending wage decision, the cheap fast consult, the wage-band comparison, then the player's own decision.
- **Safe practice:** the wage-band table is a preview; payroll changes only after a confirmed change.

## Usability risks

- **Missing a same-day decision while waiting for the reply** - prevention: the labour card warns when the decision closes before the reply; recovery: decide now or delay, both explicit.
- **Assuming advice changed the wage** - prevention: the reply carries an advice-only banner; recovery: the labour plan records who changed what.
- **Trust risk: an advisory reply blocking payroll** - prevention: the payroll board names the union hold and its remedy; recovery: one click rebooks or opens the consult (`src/farmbench/tools/registry/labor-payroll.ts:51-62`).
- **Misreading a wage band as a recommendation** - prevention: bands are a table with numeric values and text, not a heat map; recovery: the reply's trade-off line grounds the choice.
- **A missing wage-band value shown as $0/day** - prevention: an unpublished band reads "not published" (`src/_astro/src/game/crew-plan.ts:712-714`); recovery: the reply remains the guidance and the plan says the band is unknown.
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
