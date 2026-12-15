# Food-safety and traceability farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/37-food-safety-traceability-farmer.md`. Focus: the Guided Farm experience of keeping every animal and lot saleable through treatment, withdrawal, testing and lineage over a full season.

## Player fantasy

Nothing you sell ever comes back. You know what each animal received, when the withdrawal ends, and where every lot came from - so the buyer's test is a formality, not a gamble. The fantasy is custody: a chain from field or herd to buyer that you can prove, and the quiet pride of a season with zero rejected loads.

## Goals

- **See every blocker early**: withdrawal countdowns, holds, quarantines, standstills, movement certificates and missing lineage on one safety board.
- **Treat correctly**: product and species rules, dose, route, vet script, per-head versus whole-herd scope, minimum withdrawal and overdose extension.
- **Test honestly**: keep the read-only safety status separate from the buyer's test at sale, and accept that a lot's test outcome is seeded and stable.
- **Trace every lot**: source identity, inherited withdrawal, origin completeness and lineage through processing.
- **Pass every gate**: withdrawal, quarantine, standstill, movement certificate, traceability and failed test - in the same order at every outlet.
- **Keep evidence**: chain audits, field verification and log entries that an inspector can read.
- **Close the season**: reconcile rejected and completed sales, fines, inventory removal and NAV.

## Where it appears

- **Guided Farm:** the Food safety desk, the Herd health card, the Treatment log, the Withdrawal countdown, the Lot passport and the Sale gate banner; suggestion cards ("Lot 14 is clear to sell tomorrow"); journal and inbox results.
- **Manual:** the livestock, market and records tool groups (treat, sell, process, audit, log) with entity pickers instead of free-text ids - brief here.
- **AI cockpit:** the safety status reads, treatment and sale calls, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the safety board: a withdrawal chip, a quarantine, a lot with missing origin, a test due.
2. **Choose** the action: treat, wait, record a vet script, process, sell, or file evidence.
3. **Confirm** after a preview of cost, withdrawal length, and which lots the action will affect.
4. **See** the result: the countdown starts, the lot passport updates, the sale gate opens or refuses.
5. **Plan** the next sale window around the withdrawal clock on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read safety status | Food safety desk | Herd, lot | Shows withdrawal countdowns, lineage, holds and enabling tools |
| Treat an animal or herd | Herd health > Treat | Product, species, dose, route, scope, vet | Records the treatment and starts the withdrawal clock |
| Record a vet script | Treatment dialog | Script | Satisfies the veterinarian-script requirement |
| Process a batch | Value-added card | Source lot, quantity | Creates a finished lot with inherited withdrawal and lineage |
| Check a lot's lineage | Lot passport | Lot | Shows origin, source lots, processing steps and inherited clocks |
| Sell | Sale gate | Lot, outlet, quantity | Runs the gate in order and settles or refuses |
| Send to processing | Processing queue | Animals, processor | Moves stock with the same gate checks |
| Record a chain audit | Evidence drawer | Chain, duty, status | Persists bounded evidence an inspector can read |
| File a log entry | Records drawer | Actor, action, target | Adds human-filed evidence |
| Review the season | Season summary | - | Reconciles rejected sales, fines, inventory and NAV |

- Herd, animal, lot, outlet, product and vet script are pickers with context (herd with head count, lot with withdrawal state, outlet with the gates it enforces), never typed ids; a product not cleared for the species is grouped under "Not for this species" with the reason.
- Dose is a bounded number against the label (min, max, step, unit mL per head) with the route as a select; quantity at sale is bounded by the lot's usable head; the scope toggle (head or herd) states how many animals each choice affects before it is set.

## Screens and panels

- **Safety board:** one row per herd or lot with a withdrawal countdown, quarantine chip, origin completeness and the next enabling action.
- **Treatment dialog:** product, species, dose, route, scope (head or herd), vet script, and the computed withdrawal with an overdose warning.
- **Lot passport:** origin, lineage tree, processing steps, inherited withdrawal, grade and the sale outlets it may use.
- **Sale gate panel:** each check in execution order - withdrawal, quarantine, standstill, movement certificate, traceability, buyer test - with pass, fail and the remedy.
- **Evidence drawer:** chain audits and log entries with a source chip (you or the machine).
- **Empty state:** "No livestock yet. The herd card starts with animals; the safety board follows them from the first treatment."

## Feedback and consequences

- **Before commitment:** treatment cost and withdrawal; processing lineage; the gate checks and which outlet takes the lot.
- **After commitment:** journal lines, the updated countdown, the lot passport, cash and inventory deltas.
- **Warnings:** overdose extension, withdrawal active, quarantine, standstill, missing origin, movement certificate needed.
- **Never hide:** the exact reason a sale is blocked, the days remaining, or the treatment that caused it - and never preview the seeded buyer-test outcome.
- **In-dialog receipt:** a treatment or sale ends on a receipt stage inside the dialog - the withdrawal length started, which lots it affects, the gate rows that passed or refused, and cash or inventory deltas - with "Do another" for the next animal.
- **Deal visible before commitment:** the sale form shows every gate row in execution order with pass, fail and remedy, the outlet that takes the lot, and the net after fees, before the sell button; the treatment dialog shows the computed withdrawal and any overdose extension before confirm.

## Progression and unlocks

- **New player:** one animal and one treatment; the withdrawal chip is the first lesson.
- **Early:** the first sale gate and a cleared countdown.
- **Mid game:** processing and the finished-good gate; chain audits.
- **Later:** multiple lots, a full evidence trail, and a season with no rejects.

## Failure and recovery

- "This lot is under withdrawal for 5 more days (product X, treated on day 120)." -> The countdown links to the treatment.
- "The buyer rejected this lot: residue above tolerance. The lot is quarantined; no sale until review." -> The quarantine card shows the next step.
- "Lineage is incomplete: this finished good has no source lot." -> The processing record must name its input.
- "A movement certificate is required before this animal leaves the farm." -> Request it from the gate card.
- "The test outcome is per lot; retrying the same lot will not change it." -> Sell a different lot or process it further.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Treatment and movement are work orders that need a qualified hand; the record names who did it and the withdrawal follows the animals, not the worker.
- The crew's tasks show on the safety board when a withdrawal or quarantine makes them impossible.
- No automation sells a quarantined lot; the gate is always enforced.

## Accessibility and comfort

- Countdowns read as "5 days" plus a date, never a color alone.
- Lot IDs are short and copyable; the lineage tree has a flat list alternative.
- Units (head, dozen, lb, mL) are always shown with tabular figures.
- The gate panel is keyboard-reachable from the sale form.
- Reduced motion removes the countdown tick; the number remains.
- Keyboard path is complete: Food safety desk -> herd or lot row -> action -> dialog -> confirm, with the sale gate rows focusable in order, focus trapped in the dialog and returned to the row on Escape.
- At 360 px the safety board rows, the passport lineage and the gate panel stack in one column with no horizontal overflow; row actions and gate remedies are 44px targets; axe is clean (no serious/critical) on the sale gate and treatment dialog; countdown and pass/fail states carry a word, and names match visible content.

## Player mental model and learnability

- **Prerequisites:** the student knows animals get sick, medicine has a waiting period, and buyers test product.
- **Likely misconception:** that a healthy-looking animal is saleable, or that the buyer test is random luck. The withdrawal clock and the lot lineage must be the visible explanation.
- **First success:** waiting out a withdrawal and passing the buyer's test on a fully traced lot.
- **Teaching order:** treat -> wait -> trace -> sell -> evidence.
- **Safe practice:** practice mode; treatment is previewed; no sale is irreversible without the gate preview.

## Usability risks

- **The withdrawal is missed because the sale does not name the lot's herd** - prevention: the gate matches lineage, and the lot passport names the source herd; recovery: the blocked sale explains which animal caused it.
- **The buyer test is read as guaranteed** - prevention: the read-only status is clearly separate from the sale test; recovery: the lot history explains the seeded result.
- **A processed lot loses its withdrawal** - prevention: inherited withdrawal appears on the finished good; recovery: block the sale until it clears.
- **A rejected lot is retried forever** - prevention: the quarantine state and the next step; recovery: review, process further, or dispose.
- **A test result is assumed changeable by retrying** - prevention: "per lot, stable" copy; recovery: a different outlet or lot.
- **A gate row is disabled with an invisible reason** - prevention: a gate that fails stays visible with its remedy ("movement certificate required - request it") rather than greyed silently; recovery: the remedy action is on the row.
- **A missing withdrawal value reads as clear** - prevention: an unpublished withdrawal shows "not published - treat as active", never 0 days; recovery: the treatment record and product label are linked.
- **A pending sale is read as settled** - prevention: until the gate completes, the amount is "pending"; recovery: the ticket shows the posted amount and the outlet.

## Emotional experience and pacing

- **Before:** vigilance - animals and people depend on you.
- **During:** the care of treating well and the patience of waiting.
- **After:** relief when a test passes; resolve when a lot is rejected.
- **Peak and ending:** the peak is a clean chain audit after a difficult treatment; the ending is the season summary with every lot accounted for. Remove the feeling of arbitrary rejection: every failed test has a cause you can read.

## Juice and feedback moments

- **Withdrawal ends** (level 2): the countdown chip turns to "clear" and the sale gate unlocks; reduced motion: static change; sound: one soft tick, opt-in.
- **Buyer test passes** (level 3): the sale ticket settles with the test line in green-text "pass" and the cash posts; reduced motion: final ticket; sound: a warm chime, opt-in.
- **Chain audit is clean** (level 2): the evidence rows all read complete and the audit card seals; reduced motion: static seal; sound: none.

## Open questions

- How graphic should treatment and rejection be for a student audience?
- How much lineage should the lot passport show before it becomes noise?
- Should the buyer test ever be previewable as a risk estimate, or never?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every blocked sale names the reason, the days remaining and the enabling action.
- [ ] The lot passport shows source herd or field, processing steps and inherited withdrawal.
- [ ] Every outlet enforces the same gates in the same order.
- [ ] The buyer's test is never previewed as a guaranteed outcome.
- [ ] Missing evidence is priced or surfaced with a rework path.
- [ ] A rejected lot stays visible with its quarantine state and the next step.
- [ ] No raw tool name, engine id or JSON appears on the safety board, passport or gate; herds, lots and outlets are named as the player knows them.
- [ ] Dose and quantity are bounded by the label and the lot, unit-labelled and defaulted; the scope choice states the head count it affects.
- [ ] The withdrawal countdown, quarantine and origin state sit beside every choice, and the seeded buyer test is never previewed as a number.
- [ ] A sale ends in an in-dialog receipt, and a test names it: a lot under withdrawal cannot pass the gate and the refusal links to its treatment.

## Core dependencies (out of scope)

- Residue test seeding, withdrawal periods and overdose extension are engine rules.
- Traceability matching, lot lineage and finished-good gates are engine authority.
- Livestock sale gates, processor queues, inspection downgrades and settlement are engine/Night truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
