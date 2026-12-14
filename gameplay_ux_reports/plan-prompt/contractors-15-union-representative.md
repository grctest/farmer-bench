# Union representative - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-15-union-representative.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. `consult_union_rep` exists and the crew panel already shows wages and payroll, but there is no "Ask the union rep" entry point, no reply card and no labour-plan comparator, so the one-night advice loop is invisible until payroll is blocked.

## What the prompt asks for

- Let the player consult a union rep for wage and working-condition advice, cheaply and quickly.
- Make the one-day lag useful: engage close to a hiring or pay decision, but not after it.
- Keep advice and action separate: the rep does not set wages.
- Be honest about standing: standing-neutral unless a real effect exists.
- Keep the consultation observable, cancellable and billed once.
- Provide a crew-panel entry, brief composer, reply card, labour plan and consult tracker.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See wages, conditions, morale | partial | partial | partial | Payroll board `people-desk.tsx:371`; hourly payroll `people-desk.tsx:573`; per-worker wage `people-desk.tsx:708`; `workforce-panel.tsx:70` |
| Ask the union rep | partial | partial | partial | `consult_union_rep` `registry/consultation.ts:324` is an uncatalogued specialist tool (`action-catalog.ts:1250`); records in `info-desk.tsx:33` |
| One-night reply tracker | partial | partial | partial | Generic record fields plus `CONSULT_REPLY_READY` notice `consultation.ts:683`; no consult chip |
| Advice vs action separation | partial | partial | partial | Advice is a string on the record; wage tools are separate forms `action-catalog.ts:433` |
| Compare wage bands and costs | no | no | no | No labour-plan table; wage bands live in the catalog (`advanced-systems.ts:142`) and are not projected |
| Apply a wage/condition change | partial | partial | partial | `Manage the crew` `action-catalog.ts:433`; `manage_workforce` `workforce.ts:37` |
| Payroll gate from advice | no | no | partial | `unionRepLabourBlock` blocks `pay_payroll` `labor-payroll.ts:51`; the block appears only as an error code |
| Standing honesty | no | no | no | The union rep has no reputation effect, and no surface says so; `reputation` skipped by `records.ts:19` |
| Cancel with fee outcome | no | partial | partial | `cancel` action `registry/consultation.ts:258`; union-rep fees are refundable `consultation.ts:1424`; no confirmation copy |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- `workforce-panel.tsx` and `people-desk.tsx` have no "Representation" section, no `Ask the union rep` button and no standing or standing-neutral note.
- `consult_union_rep` (`registry/consultation.ts:324`) is not in the chore catalog, so it appears only as a generic specialist entry (`action-catalog.ts:1250`); the brief is a raw textarea with no role, current wage or condition context.
- The one-night lag has no visible countdown ("Replies tonight"), no pending chip and no reply card; the advice is a generic record field in `InfoDesk`.
- The reply has no trade-off line. The engine returns a suggestion and confidence (`consultation.ts:1176`), but the UI never says "higher wage costs $X/day, may improve retention".
- No labour plan: wage bands per role, condition toggles with cost, and a before/after payroll estimate do not exist as a surface, even though the payroll board shows hourly rates (`people-desk.tsx:371`).
- The payroll gate is invisible until it fails: `pay_payroll` returns `ADVICE_EXPIRED` or `BELOW_ACTION_THRESHOLD` with a reason and consult id (`unionRepLabourBlock`, `consultation.ts:1222`), but nothing warns before the player tries to pay, and `language.ts:32` does not explain the codes.
- Stale advice expires after 90 days (`consultation.ts:105`); a labour decision can silently inherit an old reply with no "expired" marker.
- Cancelling refunds the $50 (union rep is in the refundable pair, `consultation.ts:1424`), but the cancel form does not state the refund or the standing outcome.
- `AIScreen`: no decision line "advice only, no term changed"; the trace lists `consult_union_rep` and `manage_workforce` as tool names.

## Proposed UX

Add a **Labour plan** card to the People desk and integrate the rep into the crew panel.

- **Crew-panel integration:** a "Representation" section with the rep's standing or an explicit "standing-neutral" line, and an `Ask the union rep` button beside the wage summary.
- **Union rep panel:** "$50 · replies tomorrow · labour specialist", a one-line scope note ("advises on wages and conditions; does not set terms"), and a cheapest/fastest badge.
- **Brief composer:** role prefilled, current wage, the condition in question, a live 12-character counter with examples, a fee line and budget chips.
- **Reply card:** a plain-language recommendation, the trade-off estimate ("+$0.50/hr costs $40/day, may improve retention"), confidence, and `Open labour plan` instead of an auto-apply button.
- **Labour plan:** a wage-band table per role (min / current / band max, retention signal), condition toggles with their cost, and a before/after payroll estimate with a confirm.
- **Consult tracker:** pending / ready with the reply night ("Replies tonight"), and a "still waiting" state past the night.
- **Gate explanation:** when payroll is held by stale or low-confidence advice, the payroll card says why and offers `Rebook the union rep` or `Read the advice`.
- **Cancellation:** a dialog stating "Fee refunded $50; no standing change" before confirming.

Primary flow: labour decision -> inspect crew and payroll -> consult -> wait one night -> read the advice and trade-off -> open the labour plan -> apply or decline -> payroll updates.

## Data and server needs

- Add a `labour` projection to `TurnContext`: wage bands per role, condition options with cost, before/after payroll estimate, retention signal and morale.
- Add `consultations` with union-rep advice (suggestion, confidence, arrival day, stale flag, gate state) and consultation ids to `entity-options.ts`.
- Project the `payrollGate` state from `unionRepLabourBlock` (`consultation.ts:1222`) so the payroll card can warn before the action fails.
- Add an explicit `standingNeutral: true` marker for the union rep rather than a silent absence.
- Add `LabourPlanView` and `WageBandView` to `protocol.ts`, sourced from the payroll engine (`catalog.labour.wage_bands`) so the cost shown matches the charge.
- Map the expired/below-threshold codes to player copy and the rebooking action.

## Accessibility

- Wage bands are a table with numeric values and a text summary, not a colour heat map.
- The one-night countdown is text ("Replies tonight").
- Money is dollars; wages are per day with units, consistently with the payroll board (`people-desk.tsx:371`).
- Reply arrival is announced in a live region.
- Reduced motion removes rep-walk animations; the advice text remains.
- The brief box shows a character count and an example.

## Player mental model and learnability

- **Prerequisites:** the student has hired a worker and can see wages and conditions in the crew panel.
- **Likely misconception:** "the union rep sets the wage." The reply is advice only; the labour plan is where the player applies a change.
- **First success:** ask the rep once with a short brief, read the recommendation, then make or decline a wage change in the labour plan.
- **Teaching order:** the pending wage decision, the cheap fast consult, the wage-band comparison, then the player's own decision.
- **Safe practice:** the wage-band table is a preview; payroll changes only after a confirmed change.

## Usability risks

- **Missing a same-day decision while waiting for the reply** - prevention: the labour card warns when the decision closes before the reply; recovery: the choice is `Decide now` or `Delay it`, both explicit.
- **Assuming advice changed the wage** - prevention: the reply carries an advice-only banner; recovery: the labour plan records who changed what.
- **Trust risk - treating the wage-band estimate as the payroll bill** - prevention: bands are a table with numeric values and text, the before/after payroll figure is labelled an estimate until confirm, and the settled payroll line is shown afterwards in dollars per day; recovery: the journal compares the estimate with the actual payroll change.
- **Misreading a wage band as a recommendation** - prevention: bands are a table, not a heat map; recovery: the reply's trade-off line ("higher wage costs $X/day") grounds the choice.
- **Expecting a standing effect that does not exist** - prevention: the panel states when the rep is standing-neutral; recovery: no decorative reputation bar appears.

## Emotional experience and pacing

- **Before:** a people decision - wages and working conditions feel weightier than a purchase.
- **During:** quick, low-stakes deliberation - one night and $50 to hear the crew's side.
- **After:** ownership of the decision, whichever way it goes.
- **Peak and ending:** the reply's trade-off line is the peak; the payroll change or recorded no-change is the ending. Remove the feeling that the rep makes the decision for you.

## Juice and feedback moments

- **Reply ready** (level 2): the consult chip flips to ready with a live-region notice; reduced motion: static chip; sound: soft bell, opt-in.
- **Wage change applied** (level 2): the payroll estimate updates and the journal records the change; reduced motion: final numbers; sound: pencil scratch, opt-in.
- **Same-day warning** (level 1): the card shows "replies tomorrow" against the closing date; reduced motion: same; sound: none. Manual stays at level 1, the cockpit at 0-1, evidence at 0.

## Open questions

- Do students understand why a one-night professional is cheaper than a vet or lawyer?
- Is the labour plan's before/after payroll estimate enough to make the wage decision legible?
- Should the rep ever have a real standing effect, or is neutrality the honest default?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can consult the rep, read the advice and then make or decline a wage change.
- [ ] The advice alone changes no wage or condition.
- [ ] The $50 fee posts once and the one-night lag is visible.
- [ ] Applying a change shows cost before confirmation and updates payroll once.
- [ ] The rep's standing effect is stated honestly.
- [ ] Out-of-scope, duplicate and no-cash paths are specific and charge nothing wrongly.
- [ ] The pending consult and its reply night are inspectable.

## Core dependencies (out of scope)

- The full labour system, retention model and how advice affects decisions are engine-owned (`consultation.ts:1176`); the UX surfaces the numbers that exist.
- Whether a union relationship should carry standing or bargaining consequences is a core design question; the UI does not invent them.
- Worker home life and off-duty stories are explicitly out of scope.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - consult reply card
- **Still open** (this report's own Gaps):
  - `workforce-panel.tsx` and `people-desk.tsx` have no "Representation" section, no `Ask the union rep` button and no standing or standing-neutral note. - still open
  - `consult_union_rep` (`registry/consultation.ts:324`) is not in the chore catalog, so it appears only as a generic specialist entry (`action-catalog.ts:1250`); the brief is a raw textarea with no role, current wage or condition context. - _likely addressed - verify_ (wave: "consult reply card")
  - The one-night lag has no visible countdown ("Replies tonight"), no pending chip and no reply card; the advice is a generic record field in `InfoDesk`. - still open
  - The reply has no trade-off line. The engine returns a suggestion and confidence (`consultation.ts:1176`), but the UI never says "higher wage costs $X/day, may improve retention". - _likely addressed - verify_ (wave: "consult reply card")
  - No labour plan: wage bands per role, condition toggles with cost, and a before/after payroll estimate do not exist as a surface, even though the payroll board shows hourly rates (`people-desk.tsx:371`). - still open
  - The payroll gate is invisible until it fails: `pay_payroll` returns `ADVICE_EXPIRED` or `BELOW_ACTION_THRESHOLD` with a reason and consult id (`unionRepLabourBlock`, `consultation.ts:1222`), but nothing warns before the player tries to pay, and `language.ts:32` does not explain the codes. - _likely addressed - verify_ (wave: "consult reply card")
  - Stale advice expires after 90 days (`consultation.ts:105`); a labour decision can silently inherit an old reply with no "expired" marker. - _likely addressed - verify_ (wave: "consult reply card")
  - Cancelling refunds the $50 (union rep is in the refundable pair, `consultation.ts:1424`), but the cancel form does not state the refund or the standing outcome. - _likely addressed - verify_ (wave: "consult reply card")
  - `AIScreen`: no decision line "advice only, no term changed"; the trace lists `consult_union_rep` and `manage_workforce` as tool names. - _likely addressed - verify_ (wave: "consult reply card")
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
