# Beet defoliator + lifter set - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are bringing in the sugar beet crop with a specialist set that tops the leaves and lifts the roots in one careful pass, then nursing the roots through a clamp until the co-op takes them. It is a race against frost, with a contract and a grade sheet on the line.

## Goals

- Make the 42-day lead and the three price figures obvious so the set arrives before the lifting window.
- Teach the sugar-beet-only scope, 200 hp tractor and 2.5 ac/h pace.
- Stage the whole chain: co-op contract → lift → clamp → hold 10-30 days with frost protection → deliver and settle on sugar/tare.
- Make frost, tare and clamp loss visible and consequential.
- Support the machine lifecycle: service, repair, lay-up, resale.

## Where it appears

- **Guided Farm:** Shop card "Beet defoliator + lifter set"; field quick action "Lift sugar beets"; the co-op contract card; the clamp card; Inbox settlement; journal; suggestion "Sign the co-op contract before lifting".
- **Manual:** Harvest machinery forms, work-order form, clamp/storage form, marketing contract tools.
- **AI cockpit:** Trace shows contract check, lift plan, clamp hold, frost protection and settlement.

## Core loop

1. **Notice** the beet lifting window and the 42-day delivery lead.
2. **Choose** to buy or lease the set; confirm the co-op buyer is in place.
3. **Confirm** tractor, operator and field scope.
4. **Lift** with a live pass: acres, pace, roots to clamp.
5. **Hold** the clamp 10-30 days, protecting from frost.
6. **Deliver** and see sugar %, tare and payment.
7. **Decide** next: service, repair, lay up, or sell the set.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy set | Shop → Equipment | Cash payment | Asset after 42-day lead |
| Lease set | Shop → lease tab | Lease preview | Usable after the same lead |
| Sign/select co-op contract | Marketing → Contract | Buyer, acres, delivery window | Contract active; delivery target set |
| Configure | Machine detail → Configure | Tractor (200 hp+), operator, crop = sugar beet | Saved setup |
| Lift field | Field quick action | Field, set, tractor, operator | Work order; roots to clamp |
| Protect clamp | Clamp card → Frost protection | Method, cost | Protected status for the night |
| Deliver roots | Clamp card → Deliver | Delivery date | Sugar/tare grade; settlement |
| Service / repair | Machine detail | Option | Cost, downtime, restored condition |
| Lay up / sell | Machine detail | Shed / sale type | Stored or disposed state |

- **Control specificity:** Deliver roots is a clamp picker plus a delivery-date picker bounded to the contract's delivery window, with the expected sugar and tare band beside each date; Protect clamp is a method select (fleece / straw / active heat) that shows each method's cost and the frost band it covers.
- **Bounds, units, defaults:** clamp days default to the current day count and are shown against the 10-30 day window; tonnes, sugar % and tare % are read-only displays with units, never editable fields.
- **Picker over id:** the co-op contract, clamp and machine are chosen by name from the farm's lists; no contract, clamp or machine id is typed.

## Screens and panels

- **Shop card:** "Specialist T3", 3 m, 2.5 ac/h, "Sugar beet only", 200 hp, "Buy $85,000", "Resale $44,625", "Lease $1,912.50/month", "42-day delivery".
- **Contract card:** co-op name, contracted acres, delivery window, expected price per tonne, and a red "No contract - roots may be refused" state.
- **Pre-lift dialog:** field acres, sugar potential, tare risk, frost forecast, clamp space, pass time and cost preview.
- **Pass card:** progress, roots lifted, clamp fill, wear indicator.
- **Clamp panel:** roots held, days in clamp (with a 10-30 day window), temperature, frost-protection status, and projected sugar/tare change per night.
- **Settlement sheet:** tonnes delivered, sugar % (11-21 band), tare % (4-20 band), deductions, and net payment.
- **Journal entry:** lift, hold, delivery and payment as linked lines.

## Feedback and consequences

- **Before commitment:** arrival date, contract status, clamp capacity, frost risk and cost preview.
- **During hold:** a daily clamp line "Day 14 - sugar holding, frost risk tonight - protect?" with the effect of protecting or not.
- **Warnings:** "No co-op contract: delivery may be refused", "Clamp day 31 - sugar loss accelerating", "Frost tonight - unprotected beets lose sugar", "Tare is high - roots are dirty", "Lifting window closes in N days".
- **After delivery:** sugar and tare are shown as bands plus a dollars breakdown, so the player connects field/hold decisions to pay.
- **Condition:** a worn set lowers pace and raises breakdown chance, shown in the pass estimate.
- **In-dialog receipt:** after delivery settles, the settlement sheet stays in the dialog - tonnes, sugar %, tare %, deductions and net payment - with "Hold another clamp" and "Service the set" as next steps.
- **The deal is visible before commitment:** before Lift the dialog shows the arrival/window line, clamp free space and fuel + labour + wear as a total; before Deliver it shows the projected sugar and tare bands and the dollars they imply, labelled estimates.

## Progression and unlocks

- Appears when the player plants sugar beets or takes a beet contract.
- Tutorial chain: contract → lift one field → protect the clamp for a week → deliver.
- Later objectives: hit the top sugar band, keep tare low, avoid a frost loss, complete a second clamp year.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Arrival after window | "This set arrives after the lifting window." | Hire or next season |
| Wrong crop | "Sugar-beet-only set." | Filtered picker |
| No contract | "No co-op contract - roots may be refused at delivery." | Open contract card |
| Clamp full | "Clamp is full. Deliver or expand first." | Deliver / expand |
| Clamp over 30 days | "Held too long - sugar is falling." | Deliver now |
| Frost | "Frost tonight. Protect the clamp or lose sugar." | One-click frost protection |
| Mud/frost/grounded | Specific reason + wear or repair option | Wait, force, repair |
| Dry tank | "Refill queued." | Wait |
| Rejected delivery | Grade reason, unchanged roots | Fix and redeliver |

## Workers and automation

- Operator required; crew panel shows assignment.
- Auto-bind suggests tractor/operator.
- Batch: sign contract, lift, protect clamp, deliver - previewed step by step.
- No robotic lifting; queued work executes at Night with a journal report.

## Accessibility and comfort

- Keyboard path through contract → lift → clamp → deliver.
- Sugar/tare shown as numbers with units and as plain sentences.
- Frost status uses icon + text.
- Reduced motion for pass animation.
- Tables of settlement lines have headers and captions.
- At 360 px the clamp panel and settlement table stack with no horizontal overflow, keeping each row's label beside its number; frost status is an icon plus a word.
- Accessible names match visible content ("Clamp day 22", "Sugar 16.4%") and axe reports no serious or critical violations with the settlement sheet open; protect and deliver controls are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has planted sugar beets, knows a co-op buys them, and can read a marketing contract.
- **Likely misconception:** lift and deliver are one step. Roots go to a clamp and must be held 10-30 days with frost protection before delivery, and sugar falls if held too long.
- **First success:** sign a co-op contract, lift one field into the clamp, protect it for a night, deliver, and read the settlement sheet.
- **Teaching order:** the contract, the 42-day lead, the lift, the clamp window and frost protection, delivery and settlement.
- **Safe practice:** refusals are non-destructive - unchanged roots, no cash moved - and the clamp panel previews sugar/tare change per night.

## Usability risks

- **Lifting with no co-op contract** - prevention: a red "No contract - roots may be refused" state on the contract card; recovery: the contract card is one click from the refusal.
- **Holding the clamp past 30 days** - prevention: "Clamp day 31 - sugar loss accelerating" with a projected change; recovery: Deliver now.
- **Ignoring frost on an unprotected clamp** - prevention: a nightly "frost risk tonight - protect?" line with the effect of each choice; recovery: one-click frost protection.
- **Treating the price figures as one number** - prevention: Buy, Resale and Lease are distinct labeled figures with the 42-day delivery pill; recovery: the shop compare shows the lead against the lifting window.
- **A delivery date outside the contract window silently accepted** - prevention: the date picker is bounded to the window and out-of-window days are disabled with the reason; recovery: the nearest valid date is offered.
- **Sugar and tare bands read as exact grades** - prevention: both are labelled bands with "settles at the co-op" beside them; recovery: the settlement sheet shows the settled value next to the band.

## Emotional experience and pacing

- **Before:** a race against frost with paperwork to get right.
- **During:** careful lifting and a watchful clamp-holding phase.
- **After:** satisfaction at settlement; candid loss when tare or frost docks the pay.
- **Peak and ending:** the settlement sheet revealing sugar and tare is the peak; the paid amount is the ending. Remove the shock of a refused delivery.

## Juice and feedback moments

- **Lift pass** (level 2): roots count to the clamp weight and the clamp fill rises; reduced motion: discrete updates; sound: lifter chain, opt-in.
- **Clamp night protected** (level 1): the frost icon flips from at-risk to protected; reduced motion: same; sound: none.
- **Settlement sheet** (level 2): tonnes, sugar %, tare %, deductions and net settle line by line; reduced motion: rows appear at once; sound: none.
- **No-contract warning** (level 1): the red contract state persists until signed; reduced motion: same; sound: none.

## Open questions

- Do students understand that beets must be held before delivery, or will they try to deliver directly?
- Is the 10-30 day clamp window a real decision, or a fixed wait with one right answer?
- Should the co-op contract be a hard gate, and does the UI say exactly what the engine does?

## Acceptance criteria

- [ ] A student can go from contract to delivered roots without touching JSON.
- [ ] The 42-day lead is shown before buying/leasing.
- [ ] Sugar-beet-only scope and 200 hp are enforced and explained.
- [ ] The no-contract state is visible and its consequence is real, not hidden.
- [ ] Clamp days and frost protection visibly change sugar/tare.
- [ ] The settlement sheet explains how sugar and tare became dollars.
- [ ] Refusals are specific and non-destructive.
- [ ] Service/repair/lay-up/resale are reachable and settle once.
- [ ] The AI cockpit can replay the same chain and show refusals.
- [ ] No raw clamp, contract or machine id appears on a player surface; the clamp and contract are picked with human labels.
- [ ] Delivery dates are bounded to the contract window, and a disabled day states why.
- [ ] Sugar %, tare % and clamp days are unit-labelled and shown against their bands before delivery.
- [ ] The settlement sheet is an in-dialog receipt that shows how sugar and tare became dollars.
- [ ] A test asserts an unprotected frost night changes the clamp's sugar line while a protected one does not.

## Core dependencies (out of scope)

- Sugar percentage, tare and clamp quality math live in the engine.
- Whether a missing co-op contract is a hard gate or only a fallback (0.8) is a core rule question; the UI must show exactly what the engine does, not promise a stricter gate.
- Clamp frost-loss modelling and delivery windows are engine-side.
