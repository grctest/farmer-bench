# Custom trucking - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-06-custom-trucking.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, with no material movement since the previous audit: the real haul path exists end to end (delivery booking, haul and settlement wizards, elevator destination board with fill and queue, CDL-exempt radius on the people desk, CDL and axle glossary entries), but the trucking crew is still a recorded-only cost with no link to that path, no delivery-planner hand-off, no driver-rule badge beside the load and no freight reconciliation. The trucking row in the shared contractor list still binds by regex rather than to `hire_contractor service=trucking`, the recorded-only warning is still dead code, and the player can still read "crew booked" as "grain moved".

## What the prompt asks for

- A filling bin is noticed, with a storage-tight warning on the field or bin card.
- The player compares three paths: an owned truck and operator, the elevator delivery path, and a hired trucking crew.
- Hiring reserves crew-days for a week and posts a locked cost, with a contract card.
- The real delivery is scheduled separately to a buyer, respecting driver rules and axle limits, and the grain visibly moves.
- A freight reconciliation compares the crew cost with the freight and receivable actually posted.
- Before booking, a banner says the hire books crew and cost and does not move grain, waive driver rules or raise axle limits.
- The delivery planner has buyer, bin, tonnes (bounded to bin stock and the axle-safe load, defaulted to the largest legal load), a "Who moves it?" segment (Hired crew / Owned truck / Elevator), an axle bar, a driver-rule badge, a freight estimate and a receiving window.
- The delivery planner shows the deal as one block before Confirm (tonnes x freight rate, distance, driver rule, receivable, bin after).
- Blocked deliveries name the rule and the fix, and keep the crew booking visible.
- Booking and delivery get separate in-dialog receipts that stay until dismissed, and the reconciliation links the pair.
- No phantom delivery: cancelling leaves no receivable, and a failed delivery never pays.
- The journal links the crew cost to the later freight so the double spend is understandable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Filling-bin notice and storage-tight warning | partial | partial | no | Storage desk lists lots and storage `storage-desk.tsx`; destination board shows elevator fill `destination-board.tsx:38-51`; no "storage tight" alert or "Move grain" verb is wired to trucking |
| Three-path comparison (owned / elevator / hired crew) | partial | partial | no | owned delivery actions exist (`schedule_delivery`, `haul_load`, `action-catalog.ts:719-732`), but the contractor board never compares them; trucking is one shared service row (`contractor-desk.tsx:52`, `:359-372`) |
| Book crew with locked cost and contract card | partial | partial | no | the wizard books via the generic hire form (`contractor-booking-wizard.tsx:74-94`); the contract card shows `status · cap · day/week` with status hard-coded `locked` (`contractor-desk.tsx:119-127`, `:461-503`; `observe-views.ts:5477`) |
| "Crew does not move grain" stated at booking | no | no | no | trucking is recorded-only in the engine (`hire-contractor.ts:628-694`; next tool `haul_load`, `contractor-capacity.ts:66`), but the board warning is dead code (`contractor-desk.tsx:419-423`) and the wizard only says "estimate only" (`contractor-booking-wizard.tsx:123-126`) |
| Next-step hand-off to the delivery path | no | no | no | `nextEnablingTool` is projected (`protocol.ts:1710-1711`; `observe-views.ts:5490`) and never rendered in the contractor desk |
| Delivery planner with tonnes, axle, driver rule, who moves it | partial | partial | no | the Haul & settle wizard picks a lot and a delivery action with an estimate (`haul-settle-wizard.tsx:97-267`; `haul-plan.ts:7-25`) and the destination board shows elevator queue and handling (`destination-board.tsx:89-196`); no axle bar, driver-rule badge or "Who moves it?" segment |
| Driver-rule and axle warnings inline | partial | partial | no | CDL-exempt radius on the people desk (`people-desk.tsx:426-439`); CDL and axle glossary terms (`glossary.ts:626-643`); the delivery form carries no badge or over-limit clamp |
| Deal shown before Confirm | partial | partial | no | the haul wizard shows a settlement estimate (`haul-settle-wizard.tsx:114-147`); the grain sale wizard shows a sale estimate (`grain-sale-wizard.tsx:71-152`); neither shows distance, driver rule, receivable and bin after together |
| Separate booking and delivery receipts linked together | partial | partial | no | the generic action dialog has a receipt stage (`action-dialog.tsx:492-505`), but the contractor wizard exits to the form (`contractor-booking-wizard.tsx:74-94`) and no surface links the two receipts |
| Freight reconciliation (hire vs freight vs receivable) | no | no | no | no panel exists; the journal shows separate ledger lines only |
| No phantom delivery on cancel or failure | partial | partial | no | the engine guards the haul lot and bushels (`hire-contractor.ts:830-845`); `cancel_contractor_booking` is not in the Astro catalog, so there is no cancel path or receipt |

Legend: yes = a dedicated, legible path in that mode; partial = the desk or raw data is reachable but not taught, gated or reconciled; no = nothing player-facing.

## Gaps

- None of the previous report's six gaps is fixed; each is re-verified below with current evidence.
- The trucking row does not open the trucking service: the per-service Book button binds by regex against the shared contractor tool list (`contractor-desk.tsx:359-372`, `:425-434`), and the Hauling row can even bind the elevator inspection quote because its description says "before hauling" and its tool name contains "quote" (`action-catalog.ts:733-739`).
- The recorded-only truth (`recordedOnly`, `nextEnablingTool`) never reaches the player, so the hire looks like a haul (`contractor-desk.tsx:419-423`; `protocol.ts:1710-1713`).
- The delivery and settlement wizards live in other desks with no back-link to the crew booking, so the double spend has no shared home (`haul-settle-wizard.tsx`; `grain-sale-wizard.tsx`).
- Driver rules and axle limits are documented (glossary `glossary.ts:626-643`, people desk `people-desk.tsx:426-439`) but not enforced or previewed in the delivery form the player actually uses.
- There is no tonnes/axle clamp, no "largest legal load" default and no disabled-with-reason treatment (`haul-settle-wizard.tsx:201-214` is the only quantity input, `min={0}`, no max).
- Bookings freeze at `status: 'locked'` (`observe-views.ts:5477`), and no freight table reconciles hire, freight, elevator fees and receivables.
- (new) The trucking quote's `nextAvailableWeek` (`protocol.ts:1683`) and the booking's `nextEnablingTool` (`:1710-1711`) are projected but unread, so peak-week and hand-off facts exist only in the payload.
- (new) The Haul & settle wizard's delivery step advances whenever an action exists, regardless of quantity (`haul-settle-wizard.tsx:41-44`, `:64`), so an empty or over-stock load is not stopped before the form opens.

## Proposed UX

- **Bin card grain line:** "Bin 2: 4,000 bu · 92% full · next buyer window Tue" with two verbs, "Move grain" and "Book a crew"; the storage-tight chip appears when the bin passes 80%.
- **Trucking board card:** truck glyph, "Custom trucking", "Books a hauling crew - the delivery is separate", "$9-$22.50/acre by demand" (base $9 from `contractor-capacity.ts:86`, 2.5x ceiling), next week and a capacity pill.
- **Trucking drawer:** base rate, peak week 31 post-harvest (`contractor-capacity.ts:100`), the 8-week strip, "What this does / does not do" (reserves crew-days and posts cost; does not move grain, waive driver rules or raise axle limits), and the standing meter.
- **Wizard Review:** adds the split banner, "This is a crew reservation, not a delivery", and a "Next: schedule delivery" line; no offer can add crew-days.
- **Confirm receipt:** week, crew-days, locked cost, "grain not moved yet", with "Schedule delivery" and "Done".
- **Delivery planner (one sheet):** buyer by name and window, bin, tonnes (bounded by bin stock and the axle-safe load, defaulted to the largest legal load), distance, "Who moves it?" segment (Hired crew / Owned truck / Elevator), an axle bar, a driver-rule badge (CDL / farm exemption within X km), freight estimate, receivable estimate and bin after. Over-limit entries clamp with the reason shown; unavailable segments are disabled with their reason.
- **Deal block before Confirm:** tonnes x freight rate, distance, driver rule, receivable, bin after - one block, no discovery after the truck leaves.
- **Delivery receipt:** tonnes hauled, freight posted, receivable, bin after, and a link to the booking receipt.
- **Freight reconciliation panel:** a season table of crew hire cost, actual freight, elevator fees, receivables and a net line, with the two receipts linked.
- **Blocked delivery:** "This load needs a CDL driver or must stay within the farm exemption. Distance: X km." plus one-action alternatives - split the load, use the elevator, hire a qualified driver - while the crew booking stays visible.
- **Cancel crew:** penalty and standing preview, then a receipt; no receivable is ever created by the hire.

## Data and server needs

- Surface `recordedOnly`, `nextEnablingTool`, `lockedCostCents`, `crewDays` and `cancellationPenaltyCents` from `ContractorBookingView` (`protocol.ts:1689-1714`) and stop hard-coding `status: 'locked'` (`observe-views.ts:5477`).
- Project the bin's stock, fill percent and receiving window from the storage/elevator views already behind `destination-board.tsx` and `storage-desk.tsx`.
- Expose axle-safe load and driver-rule status (CDL or farm exemption radius) from the people/trucking readiness fields (`people-desk.tsx:426-439`), with a clamp reason.
- Add a freight reconciliation projection joining crew hire cost, posted freight, elevator fees and receivables per season.
- Expose `cancel_contractor_booking` (`machinery.ts:1986`) in the Astro action catalog with a penalty and standing preview.
- Keep estimated freight and receivable labelled "(estimate)" until the delivery settles; a missing figure reads "not published", never 0.

## Accessibility

- The Hired/Owned/Elevator split uses text labels plus icons, never colour alone.
- Axle and driver-rule warnings are inline and announced in a summary at the top of the form, and the axle warning is part of the field's accessible description, not a hover title.
- The freight table has a caption, keyboard sorting and a text summary; at 360 px it stacks into labelled rows with no horizontal overflow.
- Money shows dollars and cents; tonnes and bushels carry units.
- Reduced motion stops the truck animation; the delivery log carries the same information.
- The "next step" chip is keyboard reachable and focus returns after dialogs close; the Deliver button's name matches its visible label.

## Player mental model and learnability

- **Prerequisites:** the student has grain in a bin and has seen the elevator delivery path, or can learn it from the delivery planner.
- **Likely misconception:** "a trucking crew delivers my grain." The banner and wizard repeat that the crew is a reservation; the delivery planner moves the grain.
- **First success:** book a crew for a week, then complete one elevator delivery end to end and see the bin drop and freight post.
- **Teaching order:** the delivery path, the crew as capacity, driver rules, then reconciling the two costs.
- **Safe practice:** the plan queue preview chains booking, delivery and reconciliation without committing any of them.

## Usability risks

- **Confusing the crew hire with a delivery** - prevention: the Review step repeats "This is a crew reservation, not a delivery" and the contract card says "Grain not moved yet"; recovery: a next-step chip deep-links to the delivery planner.
- **Ignoring driver and axle rules** - prevention: the planner shows the CDL or farm-exemption badge and an axle bar inline; recovery: a blocked delivery names the rule and offers splitting the load, the elevator or a qualified driver.
- **Expecting a receivable from the crew booking** - prevention: the booking has no delivery status and the journal line says no grain moved; recovery: the freight reconciliation matches crew cost with actual freight.
- **Losing a crew booking when delivery fails** - prevention: the booking stays visible beside the delivery error; recovery: retry delivery or cancel the crew with the penalty preview.
- **An estimated freight read as settled** - prevention: an "(estimate)" label until the delivery posts; recovery: the receipt shows settled values and the difference.
- **A disabled Deliver with no visible reason** - prevention: the button is disabled only with the blocking rule named beside it; recovery: the alternatives stay one action away.

## Emotional experience and pacing

- **Before:** pressure from a bin nearing capacity.
- **During:** planning focus while choosing between the owned truck, the delivery path and the hired crew.
- **After:** clarity at reconciliation - the double spend is understandable, not mysterious.
- **Peak and ending:** the loaded truck leaving the bin is the peak; the season freight table is the ending. Remove the illusion that paying a crew equals a delivery.

## Juice and feedback moments

- **Split banner at booking** (level 1): the confirm area repeats the crew-not-delivery sentence; reduced motion: same; sound: none.
- **Crew booked** (level 2): the contract card shows week, crew-days and the next-step chip; reduced motion: static card; sound: none.
- **Delivery** (level 2): the bin level falls, the truck or log line moves the load and the receivable appears; reduced motion: text log only; sound: diesel rumble, opt-in.
- **Freight reconciliation** (level 1): rows settle for hire cost, freight and net; reduced motion: same; sound: none.

## Open questions

- Is the crew hire ever worth it if it only records cost, or does capacity need a visible effect first?
- Do students read the driver-rule badges before submitting, or only after a block?
- Should the delivery planner open automatically after a crew booking?

## Acceptance criteria

- [ ] A student can book a trucking crew and then complete a delivery without confusing the two.
- [ ] The UI states before booking that the crew does not move grain or waive driver rules.
- [ ] A delivery changes bin stock and posts freight/receivable exactly once.
- [ ] A blocked delivery explains the driver/axle rule and offers a valid next action.
- [ ] The journal links the crew cost to the later freight so the double spend is understandable.
- [ ] Cancelling shows penalty and standing, then leaves no phantom delivery.
- [ ] The trucking crew is visibly distinct from the elevator delivery path and from other hauling services.
- [ ] Booking and delivery each end in their own in-dialog receipt, and the two are linked so the double spend reconciles.
- [ ] Tonnes are bounded to bin stock and the axle limit, default to the largest legal load, and an over-limit entry is clamped with a visible reason.
- [ ] Every freight and receivable figure is labelled an estimate until it settles; a missing figure reads "not published", never 0.
- [ ] At 360 px no surface overflows horizontally, the segment control meets 44 px, and the planner is keyboard-complete with Escape and focus return.
- [ ] Axe is clean for serious/critical and a test fails if a crew booking ever moves grain or creates a receivable.

## Core dependencies (out of scope)

- Full truck routing, distance-based freight, axle-weight physics and CDL/exemption enforcement are engine-owned. This prompt requires their outcomes to be surfaced, not reimplemented.
- Whether a trucking crew should ever unlock owned-truck dispatch is a core design choice; here the crew is only capacity and cost.
- The catalog has no named trucking company identity; a named provider with a portrait would be content/catalog work.
