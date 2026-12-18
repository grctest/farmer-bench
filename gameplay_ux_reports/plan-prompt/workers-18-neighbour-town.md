# Neighbour town (Milltown) - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-18-neighbour-town.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - Milltown is a real donation counterparty with standing, a daily intake cap, a donation history and a town board with events and rumours; but there is no Milltown card, no donation dialog that names the destination or checks its reach, no non-cash preview, and the town's events are not connected to the town's relationship. Since the previous report, `DUPLICATE_DONATION` gained plain copy and the published donation history now carries product and cash amount per record; everything else remains. The reach limit is still enforced only at commit, the confirm stage still reads as a generic tool receipt, and a produce gift still has no surface that says it earns no cash before the player commits.

## What the prompt asks for

- The town as a real counterparty: standing, donations, events and visible consequences.
- Town donations made distinct from sales and from food-bank donations.
- Distance limits taught: a donation must be delivered within the town's reach.
- A warm but working interaction with no home-life simulation.
- Guided Farm: the Milltown card in Neighbours, the Donate to town action, the events feed and the standing history. Manual: community donation and reputation tools. AI cockpit: a town relationship view with standing, donations and event outcomes.
- The loop: notice an event, donation opportunity or standing change -> open Milltown and pick Donate, Trade or Read events -> preview the distance check, standing gain and non-cash nature -> see a receipt and standing update -> keep donating or repair standing.
- Actions: view the town; donate produce; donate cash; read events; respond to complaints; check distance; pick a destination that names its kind and re-runs the reach check.
- A Milltown card with `Milltown, town`, 2.5 km south, standing, today's events and a Donate button.
- A donation dialog with lot or cash, quantity, a distance result and `No cash for produce gifts`.
- Before commitment: the standing effect, the distance result and the non-cash guarantee.
- Warnings for out-of-range and not-accepting-today; a rejection that is specific and leaves inventory untouched.
- After commitment: a receipt, a standing delta and a journal line.
- An in-dialog receipt with the destination and standing line and `Give again`, then the town feed entry.
- Unlocks: town card and events, receipt and standing history, seasonal asks, then town programs.
- Recovery: out of range (Change outlet, Cancel), town full or closed (Remind me), a complaint (Respond), a replayed donation (blocked with the receipt shown).
- Workers: donations may reuse hauling, but the town record stays separate from a sale; standing bands shared; AI mode shows the decision and its non-cash result.
- Accessibility: player units, list-readable receipts, a plain dated event feed, standing as number plus band, reduced motion, gift-versus-sale labels, keyboard completeness, 360 px, 44 px, axe-clean, and a confirm name that says Milltown and gift.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Milltown card: `Milltown, town`, 2.5 km south, standing, today's events, Donate | partial | partial | no | Record exists (`catalog/data/community/neighbours.json:50-60`); the row shows id, label, score and a risk badge (`neighbours-desk.tsx:177-198`); standing and community band appear in the panel header (`counterparty-panel.tsx:397-415`); distance and events are never on the row (`counterparty-plan.ts:105-132`) |
| Donate produce / donate cash | partial | partial | no | `donate` tool (`community.ts:1383-1392`) exposed only through the specialist fallback (`action-catalog.ts:2694-2715`) with no tailored fields; the counterparty picker labels raw ids (`entity-options.ts:255-275`) |
| Destination picker names its kind and re-runs the reach check | no | no | no | The picker is a plain id list; the reach check happens only inside the engine at commit (`community.ts:291-306`) |
| Donation dialog: lot or cash, quantity, distance result, `No cash for produce gifts` | no | no | no | No donate override in `action-fields.ts` or `tool-form-overrides.ts`; the generic form has no non-cash line |
| Intake capacity and bounded quantity | partial | partial | no | `Intake N units left` badge (`counterparty-panel.tsx:387-415`) from the community slice (`engine/community.ts:1501-1528`); no meter and no bound in the form (`community.ts:1452-1466` enforces at commit) |
| Standing gain preview and non-cash guarantee | no | no | no | No donate case in `action-summary.ts:466-483`; standing is applied only at commit (`community.ts:1510-1524`, `:1591-1599`) |
| Donation receipt with destination and standing line | partial | partial | no | Generic receipt (`action-dialog.tsx:1043-1133`); `standingGain` and `transferId` appear as generic detail rows (`outcome-banner.tsx:217-246`) |
| Donation history and standing timeline | yes | partial | no | `counterpartyCauses` reads donation history (`counterparty-plan.ts:367-429`); history projected (`observe-views.ts:2159-2183`); no dedicated timeline |
| Town events feed | partial | no | no | Town board and event offers in the Info desk (`info-desk.tsx:653-680,705-747,912-1009`); not linked to Milltown's card |
| Town rumour board | partial | no | no | `info-desk.tsx:534-565,724-747`; glossary `glossary.ts:929,948-949` |
| Out-of-range / closed / replayed refusal with recovery | partial | partial | no | Engine checks (`community.ts:291-306`, `:321-335`); `INTAKE_CAPACITY_EXCEEDED` copy (`language.ts:165-166`); out-of-range maps to the generic `INVALID_COUNTERPARTY` sentence (`language.ts:163-164`); `DUPLICATE_DONATION` copy (`language.ts:558-559`) |
| Refusal leaves inventory untouched | yes | partial | no | Engine checks before any move (`community.ts:1435-1441`); the generic error surface shows the code |
| In-dialog receipt and `Give again` | partial | partial | no | Receipt stage with `Do another` (`action-dialog.tsx:1127-1131`); no destination or standing line |
| Empty state | no | no | no | "No matching actions." (`counterparty-panel.tsx:354-356`) is not a town invitation |

Legend: yes = the mode exposes the task end to end and legibly; partial = a generic or incomplete affordance exists; no = absent from that mode; n/a = the mode has no surface for it.

## Gaps

Prior gaps were re-checked one by one against the current code; all remain open unless marked otherwise, and new findings are marked (new).

- **Milltown has no card.** It is one row among counterparties, grouped by role, showing `neighbour-town town 50`; its name, distance and south bearing are dropped by `rowFromFacts` (`counterparty-plan.ts:105-132`).
- **The donation form is generic.** `donate` has no curated fields, no lot eligibility list, no quantity bound, and no destination explanation; it is only marked irreversible (`action-catalog.ts:2512`) with the generic acknowledgement (`action-dialog.tsx:787-797`) and then emitted by the specialist fallback (`action-catalog.ts:2694-2715`).
- **The reach check is invisible until refusal.** The engine compares the town's distance with `TOWN_DONATION_MAX_DISTANCE_KM = 5` (`engine/community.ts:104`; `community.ts:291-306`), but the dialog never shows `Milltown · 2.5 km · within 5 km reach`, and the refusal sentence does not mention distance (`language.ts:163-164`).
- **Nothing says a produce gift is non-cash.** The only hint is the tool description (`community.ts:1390-1391`); there is no `No cash for produce gifts` preview or receipt line.
- **Standing gain is not previewed.** The engine computes `appliedGain` at commit (`community.ts:1510-1524`), and the donated portion is neutralized in NAV (`scoring.ts:630-653`); the form shows neither.
- **Town events are elsewhere and disconnected.** Event offers and rumours live in the Info desk (`info-desk.tsx:653-680,912-1009`), not on the town's counterparty card, so `Read events` has no entry point from Milltown.
- **The receipt is not a donation receipt.** It shows the action summary and cents lines, not the destination, the standing gain or a gift stamp (`action-dialog.tsx:1043-1133`).
- **Refusal recovery is weak.** A closed intake or a duplicate leaves only a code; there is no `Remind me`, no original receipt for a replay and no `Change outlet`. The duplicate copy now exists (fixed below) but names no receipt.
- (fixed) `DUPLICATE_DONATION` now has plain language copy: "That donation was already recorded; the earlier one stands." (`language.ts:558-559`).
- (new) The donation history now carries `productId` and `amountCents` per record (`observe-views.ts:2172-2182`), but not the destination name or `transferId`, so the history still cannot show the destination per donation or reopen a receipt.
- (new) The town reach rule is published in the engine's `donationRules` (`engine/community.ts:490-515`), but the community observation block (`engine/community.ts:1501-1528`) does not include it and no client file reads `townMaxDistanceKm`, so an in-range preview needs a projection change, not just UI work.

## Proposed UX

- **Milltown card** in Neighbours: `Milltown`, `Town`, `2.5 km south`, standing chip (`Friendly · 68/100`), `Today: Harvest festival`, `Intake 320 of 1,000 units left`, and `Donate`, `Events`, `History`.
- **Donation dialog** with two tabs, `Produce` and `Cash`: a lot picker with quantity bounded by the lot and today's intake, or a cash amount bounded by cash; a destination line `Milltown · town · 2.5 km · within 5 km reach`; and a standing preview `+2 standing (donated points are neutral in NAV)`.
- **Non-cash banner** above Confirm: `A produce gift earns no cash and no ticket. Cash gifts are separate.` The confirm button reads `Donate to Milltown`, never `Sell` or `Submit`.
- **Distance row** that re-runs when the destination changes (`Milltown` or `Milltown Food Bank`), each naming its kind and what it does with the gift.
- **Receipt stage:** `Donated 40 bu tomatoes to Milltown · +2 standing · no cash`, with `Give again` and a link to the standing history; a separate line for a cash gift, never summed with produce.
- **Town event card** fed by the existing event offers, with date, ask, phase, fee and `Attend`; the same card is reachable from Milltown and the Info desk.
- **Standing timeline:** donations (produce and cash as separate rows), trades and complaints with signed deltas and reasons.
- **Empty state:** `No town interactions yet. Read the events feed or make a first donation.`
- **Primary flow:** open Milltown -> read today's event -> Donate -> pick produce -> see `within reach`, `+2 standing`, `no cash` -> confirm -> receipt -> the event updates.

## Data and server needs

- Render the published neighbour detail (`name`, `kind`, `distanceKm`, `bearing`, `standing`) and the donation rules (`townMaxDistanceKm`, intake) from the community slice (`observe-views.ts:2158-2183`, `engine/community.ts:490-515`, `:1501-1528`).
- Surface `donationRules.townMaxDistanceKm` beside the destination, or expose a read-only `check_donation` projection so the dialog can say in-range before commit.
- Publish the lot eligibility result (`donationOutletDecision`, `engine/community.ts:278-300`) to the dialog instead of only the post-commit code.
- Include `standingGain`, `appliedGain`, `transferId` and the destination name in a typed donation receipt (`community.ts:1510-1524`).
- Map the town-distance refusal to its own code and copy rather than the generic `INVALID_COUNTERPARTY` (`language.ts:163-164`).
- Keep the event feed where it is (`info-desk.tsx:912-1009`) but read the same rows from the Milltown card.

## Accessibility

- Distance in the player's unit setting with the reach limit beside it.
- Receipts are lists, not colour-coded cards; produce and cash are separate labelled rows.
- The event feed is a plain dated list; standing is number plus band.
- Reduced motion removes map pulse; the feed remains.
- Buttons distinguish gift from sale in their labels; the confirm accessible name is `Donate to Milltown, a gift with no cash`.
- The dialog and feed are keyboard-complete, the card stacks at 360 px, and Donate keeps a 44 px target.
- Axe is clean of serious/critical violations in the donation dialog.

## Player mental model and learnability

- **Prerequisites:** the student knows the Neighbours directory, has a lot or cash to give, and understands that a donation is not a sale.
- **Likely misconception:** donating produce pays cash or counts as a sale. The dialog must say `No cash for produce gifts` and show only a standing gain.
- **First success:** donate one lot to Milltown within range, see the receipt with no cash line, and watch the town feed record it.
- **Teaching order:** open the town card, read an event, donate produce, read the standing history, then respond to a complaint.
- **Safe practice:** the dialog checks distance and previews standing before confirming, and a rejected donation leaves inventory untouched.

## Usability risks

- **Expecting payment for a produce gift** - prevention: the dialog and receipt label it non-cash; recovery: sale channels are listed beside the donation so the player can sell instead.
- **Delivering out of town range** - prevention: the dialog shows `Within town reach` or the distance before confirming; recovery: `Change outlet` or `Cancel` with the lot kept.
- **Confusing a town donation with a food-bank donation** - prevention: each destination names its kind and what it does with the gift; recovery: history shows the destination per donation.
- **The distance check silently passing after the destination changes** - prevention: the reach result is re-run and restated for the newly chosen destination; recovery: the dialog blocks with the distance and `Change outlet`.
- **A cash gift and a produce gift sharing one total row** - prevention: separate lines and buttons; recovery: the receipt and history list them apart.

## Emotional experience and pacing

- **Before:** goodwill and curiosity about what Milltown needs.
- **During:** a warm, simple choice - what to give and how much.
- **After:** pride from the receipt and standing gain; no sting when a gift is refused, just a clear reason.
- **Peak and ending:** the event ask that matches something the farm grew this season is the peak; the standing timeline after a year is the ending. Remove any feeling that a gift was a transaction in disguise.

## Juice and feedback moments

- **Donation receipt** (level 2): the receipt unfolds with the lot and standing lines; reduced motion: static receipt; sound: none.
- **Town event arrives** (level 1): the event card enters the feed with its date; reduced motion: same; sound: a soft bell, opt-in.
- **Standing band change** (level 2): the band word updates with a one-line reason; reduced motion: word and number only; sound: none.

## Open questions

- Is a non-cash donation satisfying, or does the player need a visible town benefit (a stand, a festival) to feel the gift landed?
- What distance limit teaches `local` without feeling arbitrary - is 2.5 km the right reach for a trucked donation?
- Should cash gifts and produce gifts share one standing scale or reward different things?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can donate to Milltown and see that produce gifts earn no cash.
- [ ] The distance limit is checked and explained before commitment.
- [ ] Standing changes are visible and persist.
- [ ] A town donation is clearly distinct from a food-bank donation and from a sale.
- [ ] Rejected donations leave inventory unchanged.
- [ ] No raw tool name, JSON or town id appears on the town card; it reads `Milltown, town`.
- [ ] Quantity and cash amounts are bounded and unit-labelled, and the distance check re-runs when the destination changes.
- [ ] The dialog restates destination, distance result, standing gain and `No cash for produce gifts` before confirm, and ends in an in-dialog receipt.
- [ ] A cash gift and a produce gift are never summed into one line.
- [ ] At 360 px the card and dialog do not overflow, axe is clean of serious/critical violations, and a test names the out-of-range block.

## Core dependencies (out of scope)

- Standing deltas, donation eligibility, distance limits, intake and cash-gift accounting are engine rules (`engine/community.ts:265-344`, `:490-515`; `engine/scoring.ts:630-653`; `tools/registry/community.ts:1383-1600`); the UX presents them.
- The town catalog entry is catalog data (`neighbours.json:50-60`); the UX reads it.
- No social or home-life simulation is intended.
