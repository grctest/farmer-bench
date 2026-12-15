# Food safety and traceability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/37-food-safety-traceability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. An ordered sale gate, withdrawal clocks, a grain lot passport and processing hold badges already exist, but there is no safety board, no curated treatment form with a computed withdrawal, no livestock lot passport or lineage tree, no evidence drawer, and no season reconciliation.

## What the prompt asks for

- **See every blocker early:** withdrawal countdowns, holds, quarantines, standstills, movement certificates and missing lineage on one safety board.
- **Treat correctly:** product and species rules, dose, route, vet script, per-head versus whole-herd scope, minimum withdrawal and overdose extension.
- **Test honestly:** keep the read-only safety status separate from the buyer's test at sale; a lot's test outcome is seeded and stable.
- **Trace every lot:** source identity, inherited withdrawal, origin completeness and lineage through processing.
- **Pass every gate:** withdrawal, quarantine, standstill, movement certificate, traceability and failed test, in the same order at every outlet.
- **Keep evidence:** chain audits, field verification and log entries an inspector can read.
- **Close the season:** reconcile rejected and completed sales, fines, inventory removal and NAV.
- A Food safety desk, Herd health card, Treatment log, Withdrawal countdown, Lot passport, Sale gate banner, in-dialog receipts and deal previews.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Safety board across herds and lots | no | no | no | No board; herd page rows at `animals-desk.tsx:1818`; no Office tab for safety |
| Withdrawal countdown | yes | yes | no | `herd-plan.ts:407` clocks; rows at `animals-desk.tsx:1838`; copper card `:809` |
| Ordered sale gate | yes | partial | no | `herd-plan.ts:853`; banner `sale-gate-banner.tsx:35`; herd page `animals-desk.tsx:1890`, `:2010` |
| Gate per outlet, same order | partial | partial | no | Herd gate only; grain gate at `sale-estimate.ts:188`; outlet-specific checks are `not-published` at `herd-plan.ts:920` |
| Treatment form (dose, route, scope, vet script) | partial | yes | no | `manage_livestock` hints cover only head and housing at `action-fields.ts:810`; treat action `action-catalog.ts:408` |
| Computed withdrawal and overdose extension preview | no | partial | no | Overdose extension is engine-side (`livestock-husbandry.ts:1208`); no preview in the UI |
| Lot passport (origin, lineage, inherited withdrawal, grade, outlets) | partial | partial | no | Grain only: `lot-quality.ts:375`, `storage-desk.tsx:168`, `:777`; no livestock lot passport |
| Processing inherits withdrawal and lineage | partial | partial | no | Held/withdrawal badge `processing-desk.tsx:827`; source lot line `:375`; gate on record fields `:217` |
| Buyer test never previewed | yes | yes | no | Gate row is `not-published` with a reason `herd-plan.ts:934`; no seeded outcome shown |
| Rejected lot quarantine with next step | partial | partial | no | Gate banner plus alerts; no quarantine card |
| Evidence drawer with source chip | partial | partial | no | Chain audit action `action-catalog.ts:1139`; chain view exists; no evidence drawer |
| Season summary (rejects, fines, inventory, NAV) | no | no | no | No reconciling view; `settlementRecap` at `settlement-plan.ts:411` is turn-scoped |
| Empty state | partial | no | no | Herd empty states; no safety-board empty state |

Legend: **Guided Farm** = the `/game` Office desks and action dialogs; **Manual** = the `/play` tool browser; **AI cockpit** = the `/ai` run view and its linked transcripts. yes = present and specific; partial = a related surface exists but a prompt requirement is missing; no = absent in the current source.

## Gaps

- **No safety board.** Data is split across Animals (`animals-desk.tsx:1818`), Processing (`processing-desk.tsx:827`), Market gates (`sale-estimate.ts:188`) and Storage passports (`storage-desk.tsx:777`); no one row per herd or lot with countdown, quarantine, origin and next action.
- **The treatment form is not curated.** `action-fields.ts:810` gives `manage_livestock` only head and housing hints, so dose, route, scope and vet script fall back to raw schema fields, and the withdrawal is not computed before confirm.
- **The gate is per herd, not per lot.** `saleGate` (`herd-plan.ts:853`) runs on one herd; movement certificate, traceability and buyer test are honestly marked `not-published` (`:920`-`:940`) because the observation does not carry them - but the player gets no per-lot path.
- **A withdrawal block has no remedy link.** Only standstill and quarantine rows carry a `remedy` (`herd-plan.ts:875`); the withdrawal row (`:889`) links nothing back to its treatment.
- **The lot passport is grain-only.** `storageLotPassport` (`lot-quality.ts:375`) is rendered only in the Storage desk (`storage-desk.tsx:168`); livestock lots have no origin, lineage or inherited-withdrawal passport.
- **Lineage is a sentence.** Processing shows one source lot (`processing-desk.tsx:375`), not a tree with steps.
- **No evidence drawer.** Chain audits are a generic form (`action-catalog.ts:1139`) and there is no list of evidence with a source chip.
- **No overdose extension preview.** The engine extends the withdrawal on overdose (`livestock-husbandry.ts:1208`) but the dialog never shows it.
- **No season reconciliation.** Rejected and completed sales, fines, inventory removal and NAV are never totalled together.
- **Countdown rows are bare numbers.** `animals-desk.tsx:1838` renders "N day(s)" without the date or the treatment that caused it.

## Proposed UX

One `Food safety` desk (or a `Safety` section at the top of Animals) built as a single board with progressive depth:

1. **Safety board:** one row per herd or lot - id, species or product, a countdown chip (`5 days · clears day 132`), quarantine chip, origin completeness (`complete` / `missing source lot`), and the next enabling action. Rows sorted by the soonest blocker; a filter for `Under withdrawal`, `Quarantine`, `Missing lineage`.
2. **Row detail (drawer, not a new page):** treatment log with product, day, withdrawal end and the gate rows in engine order; each row has a status word plus icon, a detail and a remedy button when one exists.
3. **Treatment dialog:** product picker by species, dose bounded by the label (mL/head), route select, scope toggle that states the head count it affects, vet script field, then a computed withdrawal line and an overdose-extension warning - all before confirm, with a receipt listing what started and which lots it affects.
4. **Lot passport:** origin, a flat lineage list with a tree toggle, processing steps, inherited withdrawal, grade and the outlets the lot may use.
5. **Sale form:** the gate rows in execution order, the outlet that would take the lot, the net after fees, and `pending` until the gate completes. The buyer test is never previewed as a number.
6. **Evidence drawer:** chain audits and log entries, each with a `you` or `machine` source chip and a copyable reference.
7. **Season summary:** completed vs rejected sales, fines, inventory removed, and NAV - one table, one plain verdict.

Keep the board to a single column of rows; the passport and evidence are drawers.

## Data and server needs

- Curated `treat` fields in `action-fields.ts` (product, species, dose bounds, route, scope, vet script) and a preview that returns the computed withdrawal and overdose extension.
- A per-lot gate view: the herd observation does not carry certificate, traceability or buyer test (`herd-plan.ts:920`), so the sale response or a lot slice must publish them, or the row keeps its honest `not checked` state.
- A livestock lot passport projection (origin, source lots, processing steps, inherited withdrawal, outlets), mirroring `StorageLotPassport` (`lot-quality.ts:367`).
- Withdrawal rows with the treatment day and product, not only a day count.
- Evidence records with a source field so the drawer can show `you` or `machine`.
- Season totals from the ledger, inventory removal and NAV; bankruptcy classification stays engine-owned.

## Accessibility

- Countdowns read as "5 days" plus a date, never a colour alone.
- Lot ids are short and copyable; the lineage tree has a flat list alternative.
- Units (head, dozen, lb, mL) are always shown with tabular figures.
- The gate panel is keyboard-reachable from the sale form; rows focus in order, focus is trapped in the dialog and returned to the row on Escape.
- Reduced motion removes the countdown tick; the number remains.
- At 360 px board rows, passport lineage and gate panel stack in one column with no horizontal overflow; row actions and remedies are 44 px targets; axe is clean on the sale gate and treatment dialog; pass/fail carries a word and names match visible content.

## Player mental model and learnability

- **Prerequisites:** animals get sick, medicine has a waiting period, and buyers test product.
- **Likely misconception:** a healthy-looking animal is saleable, or the buyer test is random luck. The withdrawal clock and lot lineage must be the visible explanation.
- **First success:** waiting out a withdrawal and passing the buyer's test on a fully traced lot.
- **Teaching order:** treat, wait, trace, sell, evidence.
- **Safe practice:** practice mode; treatment is previewed; no sale is irreversible without the gate preview.

## Usability risks

- **The withdrawal is missed because the sale does not name the lot's herd** - prevention: the gate matches lineage and the passport names the source herd; recovery: the blocked sale explains which animal caused it.
- **The buyer test is read as guaranteed** - prevention: the read-only status is clearly separate from the sale test; recovery: lot history explains the seeded result.
- **A processed lot loses its withdrawal** - prevention: inherited withdrawal appears on the finished good; recovery: block the sale until it clears.
- **A rejected lot is retried forever** - prevention: the quarantine state and the next step; recovery: review, process further, or dispose.
- **A test result is assumed changeable by retrying** - prevention: a "per lot, stable" line; recovery: a different outlet or lot.
- **A gate row is disabled with an invisible reason** - prevention: a failing gate stays visible with its remedy ("movement certificate required - request it"); recovery: the remedy action is on the row.
- **A missing withdrawal value reads as clear** - prevention: an unpublished withdrawal shows "not published - treat as active", never 0 days; recovery: the treatment record and product label are linked.
- **A pending sale is read as settled** - prevention: until the gate completes the amount is `pending`; recovery: the ticket shows the posted amount and outlet.

## Emotional experience and pacing

- **Before:** vigilance - animals and people depend on you.
- **During:** the care of treating well and the patience of waiting.
- **After:** relief when a test passes; resolve when a lot is rejected.
- **Peak and ending:** the peak is a clean chain audit after a difficult treatment; the ending is the season summary with every lot accounted for. Remove the feeling of arbitrary rejection: every failed test has a cause you can read.

## Juice and feedback moments

- **Withdrawal ends** (level 2): the countdown chip turns to `clear` and the sale gate unlocks; reduced motion: static change; sound: one soft tick, opt-in.
- **Buyer test passes** (level 3): the sale ticket settles with the test line reading `pass` and the cash posts; reduced motion: final ticket; sound: a warm chime, opt-in.
- **Chain audit is clean** (level 2): evidence rows all read complete and the audit card seals; reduced motion: static seal; sound: none.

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
- [ ] No raw tool name, engine id or JSON appears on the board, passport or gate; herds, lots and outlets are named as the player knows them.
- [ ] Dose and quantity are bounded by the label and the lot, unit-labelled and defaulted; the scope choice states the head count it affects.
- [ ] The withdrawal countdown, quarantine and origin state sit beside every choice, and the seeded buyer test is never previewed as a number.
- [ ] A sale ends in an in-dialog receipt, and a test names it: a lot under withdrawal cannot pass the gate and the refusal links to its treatment.

## Core dependencies (out of scope)

- Residue test seeding, withdrawal periods and overdose extension are engine rules.
- Traceability matching, lot lineage and finished-good gates are engine authority.
- Livestock sale gates, processor queues, inspection downgrades and settlement are engine/Night truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
