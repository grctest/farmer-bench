# Food safety and traceability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/37-food-safety-traceability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk has a Health tab with withdrawal clocks and a sale-block banner that disables sale actions, the Processing desk has a guided batch wizard, and saleable lots already show traceability, provenance and PHI flags; but there is no safety board, treatment dialog with vet script and overdose extension, lot passport with lineage, ordered sale-gate panel, evidence drawer or season reconciliation.

## What the prompt asks for

- See every blocker early: withdrawal countdowns, holds, quarantines, standstills, movement certificates and missing lineage on one safety board.
- Treat correctly: product and species rules, dose, route, vet script, per-head versus whole-herd scope, minimum withdrawal and overdose extension.
- Test honestly: keep the read-only safety status separate from the buyer's test at sale, and accept that a lot's test outcome is seeded and stable.
- Trace every lot: source identity, inherited withdrawal, origin completeness and lineage through processing.
- Pass every gate: withdrawal, quarantine, standstill, movement certificate, traceability and failed test - in the same order at every outlet.
- Keep evidence: chain audits, field verification and log entries that an inspector can read.
- Close the season: reconcile rejected and completed sales, fines, inventory removal and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Safety board: one row per herd or lot with countdown, quarantine, origin, next action | partial | partial | partial | `animals-desk.tsx:773-810` herds with hints and sale block; `:711-726` health tab; no origin completeness or board |
| Treatment dialog: product, species, dose, route, scope, vet script, withdrawal, overdose warning | partial | partial | partial | `treat` action (`action-catalog.ts:235-243`); `animalPlan` warns of withdrawal and quarantine (`season-plan.ts:172-189`); no vet script or overdose line |
| Withdrawal countdown links to the treatment | partial | partial | partial | `withdrawalClocks` (`herd-plan.ts:281-331`); `animals-desk.tsx:716-726` clock rows; no link to the causing treatment |
| Lot passport: origin, lineage, processing steps, inherited withdrawal, grade, outlets | partial | partial | partial | `lot-quality.ts:346-460` storage passport; `:182-195` traceability and provenance on saleable lots; no livestock or finished-good lineage tree |
| Sale gate in execution order with pass/fail and remedy | partial | partial | partial | `SaleBlockBanner` and disabled sale actions (`animals-desk.tsx:783-810`, `:954-961`); `saleBlock` (`herd-plan.ts:603-652`); finished-good gates are engine-only (`food-safety.ts:420-431`) |
| Evidence drawer: chain audits and log entries with a source chip | partial | partial | partial | `chain-audit` guided action (`action-catalog.ts:741-746`); Programs desk audits; no evidence drawer or source chip |
| Quarantine, standstill, movement certificate | partial | partial | partial | `quarantine` action (`action-catalog.ts:264-271`); `issueMovementCertificate` (`livestock-movements.ts:253-407`); no movement-certificate UI |
| Read-only safety status kept separate from the buyer test | yes | partial | partial | Lot inspection gauges (`market-depth.tsx:200-240`); seeded buyer test is never previewed (`food-safety.ts:166-271`); the separation is implicit, not explained |
| Residue test action with fee and outcome | partial | yes | partial | `residue-test` action (`action-catalog.ts:632-637`); `residueTestOutcome` (`food-safety.ts:200-271`), fine and fee `:180-188` |
| Season summary: rejected sales, fines, inventory removal, NAV | partial | partial | no | `season-recap.ts:139-163` generic money; cull quote `herd-plan.ts:565-570`; no rejection reconciliation |

Legend: yes = directly supported by a player-facing surface; partial = the data or a fragment exists but the surface is incomplete; no = absent.

## Gaps

- No safety board: the herd list carries hints and a sale block (`animals-desk.tsx:773-810`) but no single view of countdowns, holds, quarantines, missing lineage and next enabling action across herds and lots.
- The Health tab shows raw clock rows (`animals-desk.tsx:716-726`) without naming the treatment, product or day that caused each clock, so a student cannot connect cause to countdown.
- The treatment form is the generic action dialog; it has no vet-script field, no scope explanation (head versus herd) and no overdose-extension warning, though the engine models them.
- No lot passport for livestock or finished goods: `storageLotPassport` covers storage lots only (`lot-quality.ts:346-460`), and the saleable-lot quality list shows a provenance id without a lineage tree or inherited withdrawal.
- No ordered sale-gate panel. The Animals desk disables sale actions from `saleBlock` (`animals-desk.tsx:804`), but withdrawal, quarantine, standstill, movement certificate, traceability and buyer test are not shown in execution order with remedies.
- Movement certificates and standstills have no surface at all, though `issueMovementCertificate` and `movementReport` exist (`livestock-movements.ts:253`, `:793`).
- No evidence drawer with a source chip (you or the machine); chain audits are a generic action and audit records are buried in records.
- The read-only status versus the buyer test is not explained, so "passes inspection" can be read as "will pass the buyer".
- No season reconciliation of rejected sales, fines, inventory removal and NAV.

## Proposed UX

- **Food safety desk (Office):** a safety board, one row per herd or lot, with a withdrawal countdown chip, quarantine chip, origin-completeness chip (complete / missing source), the next enabling action as a button, and a filter for "blocked only".
- **Herd health card:** withdrawal countdowns each naming the product, treatment day and days remaining, with a link to the treatment record; quarantine window; current holds; and the sale outlets blocked.
- **Treatment dialog:** product picker, species rule line, dose and route, scope (head or herd) with an explicit head-count, vet script field when required, the computed withdrawal, and an overdose warning that shows the extension before confirm. The preview lists the lots affected.
- **Lot passport:** origin herd or field, source lots, processing steps, inherited withdrawal, grade and the sale outlets it may use; the lineage tree has a flat list alternative.
- **Sale gate panel:** each check in execution order - withdrawal, quarantine, standstill, movement certificate, traceability, buyer test - with pass, fail and the remedy. The buyer test reads "checked at sale - outcome is per lot and not previewed".
- **Evidence drawer:** chain audits and log entries with a source chip (you or the machine) and a copyable id an inspector could read.
- **Season summary:** rejected and completed sales, fines, inventory removed, and NAV, with each rejected lot still visible and its quarantine state.
- **Primary flow:** safety board -> blocked row -> treatment or certificate -> gate panel -> sell -> evidence -> season summary.

## Data and server needs

- Project the food-safety and movement state (`food-safety.ts`, `livestock-movements.ts`) into `DeskViews` (`protocol.ts:931-962`) as a typed `FoodSafetyView`: herd clocks with causes, quarantine, stands, lots with origin completeness, gate results and evidence.
- Extend `PreviewResult.details` for a treatment with cost, withdrawal by product, overdose extension, scope and affected lot ids, using engine values only.
- Never include the seeded buyer-test outcome in any preview, log or redacted field; keep it opaque at the gate and after settling only.
- Add guided verbs in `action-catalog.ts` for vet script, movement certificate and lot processing lineage beside the existing treat, quarantine and chain-audit actions.
- Group rejected sales and fines from the ledger for the season summary rather than summing in the client.
- Keep `redactSeeds`; herd, lot and certificate ids must survive redaction.

## Accessibility

- Keyboard path: farm map -> Food safety desk -> board row -> action -> dialog -> confirm; the gate panel is keyboard-reachable from the sale form.
- No colour-only status: each gate row carries an icon and a word, and a countdown reads "5 days" plus a date.
- Units everywhere: head, dozen, lb, mL, days, $, with tabular figures.
- Lot ids are short and copyable; the lineage tree has a flat list alternative; the gate panel is a table with row headers.
- Reduced motion removes the countdown tick and the gate unlock pulse; the number and state remain.
- Explain "withdrawal", "quarantine", "residue", "tolerance", "standstill" and "lineage" on first use; withdrawal and quarantine already exist in `glossary.ts:150-198`.

## Player mental model and learnability

- **Prerequisites:** animals get sick, medicine has a waiting period, buyers test product, and a lot is only saleable if you can say where it came from.
- **Likely misconception:** that a healthy-looking animal is saleable, or that the buyer test is random luck. The withdrawal clock and the lot lineage must be the visible explanation.
- **First success:** waiting out a withdrawal and passing the buyer's test on a fully traced lot.
- **Teaching order:** treat -> wait -> trace -> sell -> evidence.
- **Safe practice:** practice mode; treatment is previewed; no sale is irreversible without the gate preview; a rejected lot can be inspected without retrying it.

## Usability risks

- **The withdrawal is missed because the sale does not name the lot's herd** - prevention: the gate matches lineage and the lot passport names the source herd; recovery: the blocked sale explains which animal caused it.
- **The buyer test is read as guaranteed** - prevention: the read-only status is clearly separate from the sale test, and the gate says the outcome is per lot; recovery: the lot history explains the seeded result after the fact.
- **A processed lot loses its withdrawal** - prevention: inherited withdrawal appears on the finished good; recovery: block the sale until it clears.
- **A rejected lot is retried forever** - prevention: the quarantine state and the next step are visible; recovery: review, process further, or dispose.
- **Trust risk: a test result is assumed changeable by retrying** - prevention: "per lot, stable" copy on the gate and the lot; recovery: a different outlet or a further-processed lot.

## Emotional experience and pacing

- **Before:** vigilance - animals and people depend on you.
- **During:** the care of treating well and the patience of waiting.
- **After:** relief when a test passes; resolve when a lot is rejected.
- **Peak and ending:** the peak is a clean chain audit after a difficult treatment; the ending is the season summary with every lot accounted for. Remove the feeling of arbitrary rejection - every failed test has a cause you can read.

## Juice and feedback moments

- **Withdrawal ends** (level 2): the countdown chip turns to "clear" and the sale gate unlocks; reduced motion: static change; sound: one soft tick, opt-in.
- **Buyer test passes** (level 3): the sale ticket settles with the test line reading "pass" and the cash posts to its exact value; reduced motion: final ticket; sound: a warm chime, opt-in.
- **Chain audit is clean** (level 2): the evidence rows read complete and the audit card seals; reduced motion: static seal; sound: none.

## Open questions

- How graphic should treatment and rejection be for a student audience?
- How much lineage should the lot passport show before it becomes noise?
- Should the buyer test ever be previewable as a risk estimate, or never?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every blocked sale names the reason, the days remaining and the enabling action.
- [ ] The lot passport shows the source herd or field, processing steps and inherited withdrawal.
- [ ] Every outlet enforces the same gates in the same order.
- [ ] The buyer's test is never previewed as a guaranteed outcome.
- [ ] Missing evidence is priced or surfaced with a rework path.
- [ ] A rejected lot stays visible with its quarantine state and the next step.

## Core dependencies (out of scope)

- Residue test seeding, withdrawal periods and overdose extension are engine rules.
- Traceability matching, lot lineage and finished-good gates are engine authority.
- Livestock sale gates, processor queues, inspection downgrades and settlement are engine/Night truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - No safety board: the herd list carries hints and a sale block (`animals-desk.tsx:773-810`) but no single view of countdowns, holds, quarantines, missing lineage and next enabling action across herds and lots. - likely addressed - verify
  - The Health tab shows raw clock rows (`animals-desk.tsx:716-726`) without naming the treatment, product or day that caused each clock, so a student cannot connect cause to countdown.
  - The treatment form is the generic action dialog; it has no vet-script field, no scope explanation (head versus herd) and no overdose-extension warning, though the engine models them.
  - No lot passport for livestock or finished goods: `storageLotPassport` covers storage lots only (`lot-quality.ts:346-460`), and the saleable-lot quality list shows a provenance id without a lineage tree or inherited withdrawal.
  - No ordered sale-gate panel. The Animals desk disables sale actions from `saleBlock` (`animals-desk.tsx:804`), but withdrawal, quarantine, standstill, movement certificate, traceability and buyer test are not shown in execution order with remedies. - likely addressed - verify
  - Movement certificates and standstills have no surface at all, though `issueMovementCertificate` and `movementReport` exist (`livestock-movements.ts:253`, `:793`).
  - No evidence drawer with a source chip (you or the machine); chain audits are a generic action and audit records are buried in records.
  - The read-only status versus the buyer test is not explained, so "passes inspection" can be read as "will pass the buyer".
  - No season reconciliation of rejected sales, fines, inventory removal and NAV.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
