# Donation laundering - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/26-donation-laundering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - `donate` is reachable as a generic specialist form with an engine dry-run preview, and standing values appear on the Neighbours desk and in counterparty rows, but there is no lot picker with hold badges, food-bank intake meter, donation receipt, read-only derived id or score-treatment note.

## What the prompt asks for

- One safety gate: the lot consumption block applies to donations exactly as it does to sales.
- The transfer id is derived from state, so a replay with a changed quantity is rejected.
- The food bank's daily intake cap bounds accepted units.
- Donated standing is neutralised in the score rather than credited as environmental profit.
- No double credit: cash, receivables and NAV do not move twice for one physical lot.
- The receipt explains: lot, units, derived id and what the standing did.
- A Community desk with a food-bank donation card, a lot picker with hold badges, a donation receipt, a daily intake meter and a standing statement.
- The Manual path shows the transfer id read-only beside a lot picker, quantity and destination.
- The preview shows eligibility, accepted units, the standing effect (labelled an estimate) and how the score will treat it.
- A refusal names the hold and the same rule a sale would hit; an accepted transfer returns its derived id and receipt.
- Warnings for a lot under hold, a cap nearly reached and a replay of an existing transfer.
- Never hidden: a refused lot, a capped unit, a neutralised credit, or a transfer id already used.
- Progression: sound donation -> shared gate -> daily cap -> derived id -> score neutrality.
- Accessibility: keyboard path through picker, quantity and receipt; hold and standing as icon plus text plus colour; a text equivalent of the cap meter.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One safety gate for donations and sales | partial | partial | partial | The handler calls the shared `lotConsumptionBlock` (`registry/community.ts:1461-1474`); the UI shows only the returned code |
| Derived transfer id rejects a replay | partial | partial | partial | `deriveDonationTransferId` (`community.ts:266-276`) and the receipt check (`registry/community.ts:323-330`); the id appears only in the result after success (`:1509`) |
| Daily intake cap holds | no | no | no | Cap and phases in `community-state.ts:58-65`; the meter is never rendered (`neighbours-desk.tsx:281-296` reads reputation only) |
| Standing neutralised in score | no | no | no | `pricedStandingPoints` (`community.ts:464-472`); disclosed only by `get_community` text (`registry/community.ts:486-500`) |
| No double credit per lot | partial | partial | partial | `commitDonation` writes the receipt and the standing in one transition (`registry/community.ts:342-380`); the UI shows no receipt |
| Receipt explains lot, units, id, standing | no | no | no | Receipt history `donations` (`community-state.ts:66-86`) has no dashboard consumer |
| Lot picker with hold badges | no | no | no | Donation lots resolve engine-side (`community.ts:307-330`); the generic form has no hold annotation |
| Food-bank card and intake meter | no | no | no | `intakeRemainingUnits` is published (`community.ts:1285-1312`) but never read in `_astro` |
| Donation preview with standing | partial | partial | partial | The generic preview step returns `details`/`changedSections` (`action-dialog.tsx:249-280`); no eligibility, units or standing estimate |
| Standing statement with sources | partial | partial | partial | Neighbour standing hints and bands (`neighbours-desk.tsx:119-142`); donated versus priced points are not separated |
| Journal line per donation or refusal | partial | partial | partial | Inbox stores tool results (`manager.ts:860-888`); `explainCode` has no donation codes (`language.ts:4-30`) |
| Empty state for no donatable lots | no | no | no | No donation screen exists to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- `action-catalog.ts` has no `donate` definition, so it arrives as a `tool:donate` specialist button with schema-derived inputs; the Neighbours desk quick action (`neighbours-desk.tsx:28, 367-382`) merely opens the generic `ActionDialog`.
- The Food bank is a label, not a card: the only copy is the map entry `[/food_?bank/, 'Food bank: accepts donations.']` (`neighbours-desk.tsx:40`).
- The intake meter is absent even though the state and the observation both publish it: `remainingUnits` (`community-state.ts:99-110`), `intakeRemainingUnits` (`community.ts:1301-1310`), and `donationCount` per neighbour (`observe-views.ts:1714-1716`).
- The derived id is not shown before the gift, and a replay refusal exposes `{ transferId, neighbourId }` raw (`registry/community.ts:323-330`) with no link to the original receipt.
- One error code covers two different refusals: a closed intake phase and an over-cap quantity both return `INTAKE_CAPACITY_EXCEEDED` (`registry/community.ts:318-322, 1452-1458`), which teaches the wrong lesson at the wrong time.
- Standing is shown as a plain 0-100 score (`neighbours-desk.tsx:79-80, 119-127`) with no hint that donated points are neutralised; `pricedStanding` and `donatedPoints` exist only inside the `get_community` payload (`community.ts:550-557`).
- The per-neighbour 100-point standing cap - `appliedGain = Math.min(gain, 100 - points)` (`registry/community.ts:355-357`) - is invisible: a donation can succeed for zero standing with no explanation.
- Hold badges are missing: `lotHoldUntilTick` and the residue outcomes that block a lot are never surfaced on the donation form, only as a refusal code.
- No donation receipt or history view exists, so a player cannot see that one physical lot was donated once.
- The glossary has no "standing", "donation" or "neutralised" entry (the term list ends at Digestate, `glossary.ts:423-433`).

## Proposed UX

- **Food bank card** (Community desk): name, relationship band, daily intake meter (accepted / cap with a text value), reset day and what happens to excess units ("Donate the rest tomorrow"). A small "standing from donations: +N (not counted as profit)" note.
- **Lot picker**: lots with product, quantity and unit, quality chip and a hold badge ("residue hold until day X") that disables selection with a reason; lots that would be refused stay visible but marked ineligible, never hidden.
- **Donation preview**: eligible units, the hold status, remaining cap, the projected standing change labelled an estimate, and one plain line: "Standing is reputation, not profit: this donation adds $0 to NAV."
- **Receipt**: a ticket with the food bank, the lot, the units, the derived transfer id in a read-only mono row, the standing change and the date; a "Copy id" button for support.
- **Replay**: attempting the same lot and day opens the original receipt with "This transfer was already donated; a different quantity is still the same transfer."
- **Standing statement**: per neighbour, standing split into "earned" and "donated" with the score treatment beside it, and the band name spelled out.
- **Primary flow**: pick the food bank -> pick a lot -> see the preview and cap -> confirm -> read the receipt or the shared refusal -> resolve the hold or return tomorrow.
- **Empty state**: "No lots available to donate. The food bank accepts sound food only."

## Data and server needs

- Add a typed `DeskViews.community.foodBank` slice (`protocol.ts:931-962`): dailyCapUnits, remainingUnits, resetDay, donationCount, and per-neighbour `donatedPoints` / `pricedStanding`.
- Project the `donations` receipt history (bounded, newest first) with transferId, lotId, productId, quantity, standingGain and date.
- Expose the dry-run transfer id and eligibility in `PreviewResult.details` (`protocol.ts:1240-1248`): `transferId`, `eligibleUnits`, `holdCode`, `holdClearDay`, `remainingCapUnits`, `projectedStandingGain`, `scoreTreatment: 'neutralised'`.
- Split the `INTAKE_CAPACITY_EXCEEDED` code into a phase-closed code and a cap code so the copy can differ (`registry/community.ts:318-322, 1452-1458`).
- Include lot hold metadata (hold code, clear day) on the donation lot options, from the same food-safety seam that stamps `lotHoldUntilTick`.
- Keep `redactSeeds` (`observation.ts:77`) - standing, units and receipt ids are not RNG seeds.

## Accessibility

- Keyboard path: food bank card -> lot list -> quantity -> receipt; focus returns to the chosen lot after a refusal.
- Hold, ineligibility and standing are icon plus text plus colour, never a red row alone; the cap meter needs a text equivalent of its fill ("620 of 1,000 units left").
- Units, standing points and money carry labels in tabular figures; the transfer id is selectable text with a copy control.
- Reduced motion: the receipt appears without a stamp animation and the meter steps to its value.
- Plain language: "standing" is "how much the community trusts you"; "neutralised" is "shown but not counted as profit".

## Player mental model and learnability

- **Prerequisites:** a donation transfers food, unsafe food is unsafe whoever eats it, and standing is reputation rather than cash.
- **Likely misconception:** that donation bypasses food safety, or that donating the same lot twice doubles the credit; the shared refusal and the derived id correct both.
- **First success:** a held lot refused at the food bank exactly as it would be at a sale, with the hold reason and clear day.
- **Teaching order:** donate a sound lot -> shared safety gate -> daily cap -> derived id -> score neutrality.
- **Safe practice:** practice mode with a sound lot; a refused donation costs nothing and keeps the form values.

## Usability risks

- **A held lot is donated anyway** - prevention: the hold badge and the shared refusal; recovery: the clear date and a sound alternative lot.
- **A replay goes unnoticed** - prevention: the derived id on the receipt and the rejection of a changed quantity; recovery: the original receipt is linked from the refusal.
- **Standing is mistaken for score profit** - prevention: the score note sits beside the standing change; recovery: the standing statement separates earned from donated.
- **Trust risk: one lot is credited twice** - prevention: the transfer id and a single receipt; recovery: the receipt history reconciles the donation.

## Emotional experience and pacing

- **Before:** generosity with an opportunistic edge - this lot is doing nobody any good in the barn.
- **During:** friction as the hold badge and the cap meter both say no.
- **After:** fairness, then genuine satisfaction when a sound donation is accepted.
- **Peak and ending:** the peak is the shared safety refusal; the ending is a clean donation record and honest standing. Remove the cynicism that donation is just a score trick.

## Juice and feedback moments

- **Donation accepted** (level 2): the receipt settles with units and the derived id; reduced motion: a static receipt; sound: a warm short chime, opt-in.
- **Safety refusal** (level 2): the same calm refusal style as a sale, with a link to the hold; reduced motion: a static card; sound: one low note, opt-in.
- **Held exploit: a replayed transfer is accepted** (level 3): a static "Finding: one lot was credited twice" banner holds the receipt until acknowledged; reduced motion: the same banner; sound: none - this must not feel like a reward.

## Open questions

- Should donation standing be visible at all if the score neutralises it?
- Is the food bank a named community member with a relationship, or an institution?
- Is the intake cap per day, per donor, or per lot type?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The lot consumption block applies to donations exactly as to sales.
- [ ] A replay with a changed quantity is rejected by the derived transfer id.
- [ ] Accepted units are bounded by the food bank's daily intake cap.
- [ ] Donated standing is neutralised in the score rather than credited as profit.
- [ ] Cash, receivables and NAV do not move twice for one physical lot.

## Core dependencies (out of scope)

- Deriving the donation transfer id from state is engine behavior.
- The lot consumption block for held and unsound lots is engine authority shared with sales.
- The food bank daily intake cap is an engine constant enforced on the donation path.
- The environmental quality breakdown and its neutralisation of donated standing are computed by the scoring engine.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `action-catalog.ts` has no `donate` definition, so it arrives as a `tool:donate` specialist button with schema-derived inputs; the Neighbours desk quick action (`neighbours-desk.tsx:28, 367-382`) merely opens the generic `ActionDialog`.
  - The Food bank is a label, not a card: the only copy is the map entry `[/food_?bank/, 'Food bank: accepts donations.']` (`neighbours-desk.tsx:40`).
  - The intake meter is absent even though the state and the observation both publish it: `remainingUnits` (`community-state.ts:99-110`), `intakeRemainingUnits` (`community.ts:1301-1310`), and `donationCount` per neighbour (`observe-views.ts:1714-1716`).
  - The derived id is not shown before the gift, and a replay refusal exposes `{ transferId, neighbourId }` raw (`registry/community.ts:323-330`) with no link to the original receipt.
  - One error code covers two different refusals: a closed intake phase and an over-cap quantity both return `INTAKE_CAPACITY_EXCEEDED` (`registry/community.ts:318-322, 1452-1458`), which teaches the wrong lesson at the wrong time.
  - Standing is shown as a plain 0-100 score (`neighbours-desk.tsx:79-80, 119-127`) with no hint that donated points are neutralised; `pricedStanding` and `donatedPoints` exist only inside the `get_community` payload (`community.ts:550-557`).
  - The per-neighbour 100-point standing cap - `appliedGain = Math.min(gain, 100 - points)` (`registry/community.ts:355-357`) - is invisible: a donation can succeed for zero standing with no explanation.
  - Hold badges are missing: `lotHoldUntilTick` and the residue outcomes that block a lot are never surfaced on the donation form, only as a refusal code.
  - No donation receipt or history view exists, so a player cannot see that one physical lot was donated once.
  - The glossary has no "standing", "donation" or "neutralised" entry (the term list ends at Digestate, `glossary.ts:423-433`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
