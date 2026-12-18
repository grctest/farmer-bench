# Food-safety and traceability farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/37-food-safety-traceability-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the gate is excellent, the board is missing.** The current tree has a single ordered sale gate shared by every sale family, with Blocked/Clear/Check/Not-checked states, day countdowns, remedy actions and a plain "checks run in engine order" note (`src/_astro/src/components/game/sale-gate-banner.tsx:40-141`); herd withdrawal clocks and standstill/quarantine blocks are projected (`src/_astro/src/game/herd-plan.ts:409`, `855-869`); lineage chains and hop breaks are inspectable (`src/_astro/src/game/chain-plan.ts:282`, `350`, `407`); and a three-step processing wizard plus a chain-audit action exist (`src/_astro/src/components/game/processing-batch-wizard.tsx:191-206`; `src/_astro/src/game/action-catalog.ts:1147`). What is absent is the Food safety desk itself: no board row combining withdrawal, quarantine, origin completeness and next action, no treatment dialog that previews computed withdrawal and overdose extension, no sale gate panel inside the sale form with a receipt, and no season reconciliation. The gate will tell you *why* a sale failed; it will not help you plan around the clock.

## What the prompt asks for

- A Food safety desk, Herd health card, Treatment log, Withdrawal countdown, Lot passport and Sale gate banner, plus suggestion cards and journal results.
- See withdrawal countdowns, holds, quarantines, standstills, movement certificates and missing lineage on one safety board.
- Treat correctly: product/species rules, dose, route, vet script, head vs herd scope, minimum withdrawal and overdose extension.
- Test honestly: read-only safety status kept separate from the buyer's seeded, stable test at sale — never preview the outcome.
- Trace lots: source identity, inherited withdrawal, origin completeness and processing lineage.
- Pass every gate (withdrawal, quarantine, standstill, movement certificate, traceability, failed test) in the same order at every outlet.
- Keep chain audits and log entries an inspector can read; reconcile rejected/completed sales, fines, inventory removal and NAV.
- Pickers with context, dose bounded by the label with mL/head unit, scope toggle stating head count; in-dialog receipt with "Do another".
- Keyboard gate rows in order, copyable short lot ids, flat lineage alternative, tabular units, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form or a flat fact; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Food safety desk / safety board | no | partial | no | No safety-board component; gate lives in `sale-gate-banner.tsx`; records in `records-dialog.tsx:63-91`. |
| Ordered sale gate with reasons and remedies | yes | yes | no | `sale-gate-banner.tsx:66-141`; statuses `23-38`; "checks run in engine order" `134-137`. |
| Standstill / quarantine / withdrawal blocks | yes | yes | no | `saleGate` block ids and standstill-first order `src/_astro/src/game/herd-plan.ts:808-869`. |
| Withdrawal countdown with days and date | yes | partial | no | `withdrawalClocks` `src/_astro/src/game/herd-plan.ts:409`; clock rendering `sale-gate-banner.tsx:17-21`, `73-96`. |
| Treatment dialog with computed withdrawal / overdose | partial | partial | no | Generic action form; no treatment-specific dialog or overdose preview in `src/_astro/src/game/action-catalog.ts`. |
| Vet script / dose / route / scope controls | no | partial | no | No such fields in client catalog; only generic entity pickers. |
| Buyer test kept separate and not previewed | yes | yes | no | Gate does not render a test outcome; sale estimate shows quality facts only `src/_astro/src/game/sale-estimate.ts:36-144`. |
| Lot passport: origin, lineage, inherited withdrawal | partial | partial | no | `buildChains`/`inspectHop` `src/_astro/src/game/chain-plan.ts:282`, `350`; chain view `src/_astro/src/components/game/chain-view.tsx`. |
| Processing with inherited withdrawal / lineage | partial | partial | no | Three-step wizard consumes a lot `src/_astro/src/components/game/processing-batch-wizard.tsx:140-148`, `191-206`; `batchPreview` `src/_astro/src/game/processing-plan.ts:538`. |
| Chain audit / log evidence | partial | partial | no | `record_chain_audit` `src/_astro/src/game/action-catalog.ts:1147`; evidence drawer `src/_astro/src/components/common/evidence-drawer.tsx`. |
| Every outlet enforces the same gates | partial | partial | no | Gate is shared by family (`sale-gate-banner.tsx:40-46`); no outlet comparison surface. |
| Sale/treatment receipt with "Do another" | partial | partial | no | Shared receipt `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no gate rows inside it. |
| Season reconciliation (rejects, fines, NAV) | no | no | no | Generic recap `src/_astro/src/components/game/season-recap.tsx`; settlement desk is ticket-centric. |
| AI view (safety reads, calls, codes) | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / tabular / 360 px | partial | partial | n/a | Gate rows are focusable list items with worded statuses; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No safety board.** Withdrawal, quarantine, origin completeness and the next enabling action are never combined into one row per herd/lot; the closest artifacts are the gate banner (`sale-gate-banner.tsx:66-141`) and the raw records list (`records-dialog.tsx:63-91`).
- **No treatment dialog.** There is no preview showing computed withdrawal, vet-script requirement or overdose extension before a treatment commits; the catalog has no treatment-specific action exposing those fields.
- **Gate is not inside the sale form.** `SaleGateBanner` is a standalone section (`sale-gate-banner.tsx:66-69`), so a player choosing an outlet and quantity does not see gate rows beside the deal.
- **Inherited withdrawal not surfaced on finished goods.** The processing wizard picks a lot and quantity (`processing-batch-wizard.tsx:191-206`) but does not show inherited withdrawal or lineage on the finished-good card.
- **Missing value risk.** The gate's "Not checked" state is honest (`sale-gate-banner.tsx:27`, `134-137`) but there is no "not published — treat as active" rule for a missing withdrawal on the safety board.
- **IDs on player surfaces.** Raw ids appear in the records dialog (`records-dialog.tsx:36`) and in contract/lot rows; the prompt wants short copyable ids in a disclosure.
- **No season reconciliation of rejected sales, fines and inventory removal.**

## Proposed UX

Reuse the sale gate, chain view, processing wizard, records dialog and shared receipt; add a **Food safety board** as a tab in the existing Animals/Farm Office shell, not a new desk.

- **Safety board:** one row per herd or lot with a withdrawal chip (days + date), quarantine/standstill chip, origin completeness and one enabling verb (treat, wait, record script, process, sell, file evidence). Sorting by soonest gate; "Not published — treat as active" for missing withdrawal.
- **Treatment dialog:** a purpose-built form using entity pickers (product with species clearance, vet script), dose bounded by the label with mL/head unit, route select and a head/herd scope toggle that states the affected count. Preview shows cost, computed withdrawal and overdose extension before confirm; receipt records withdrawal started, affected lots and "Do another".
- **Herb health card:** surface `withdrawalClocks` (`herd-plan.ts:409`) as a countdown with the causing treatment, not just a flag.
- **Lot passport:** reuse chain views (`chain-plan.ts:282`, `350`; `chain-view.tsx`) to show origin, source lots, processing steps and inherited withdrawal; provide a flat-list alternative to the tree.
- **Sale gate panel:** place `SaleGateBanner` (`sale-gate-banner.tsx:66-141`) inside the sale form next to outlet and quantity, with every row in engine order, pass/fail/remedy and the "buyer test not previewed" note. An outlet comparison shows which gate each enforces.
- **Evidence drawer:** keep chain audits (`action-catalog.ts:1147`) and log entries with a source chip (you/machine); add a completeness count an inspector can read.
- **Season summary:** rejected vs completed sales, fines, inventory removal and NAV with both bases.
- **Mode fit:** Guided Farm at juice 2 (a clean chain audit at 3); Manual at level 1; AI cockpit at 0–1 with a read-status row, treatment/sale call and rejection code — never an anthropomorphic "test passed!" celebration.

## Data and server needs

- Publish treatment dose bounds, species clearance, vet-script requirement, computed withdrawal and overdose extension so the dialog can preview them.
- Publish inherited withdrawal and lineage on finished-good lots; keep "not published" explicit where the engine omits it.
- Publish the full gate list per outlet including movement certificate and traceability, in the same order, without revealing the seeded buyer-test outcome.
- Publish season reconciliation fields (rejects, fines, inventory removal) from settlement state.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects the seeded test; herd, lot and gate facts survive redaction.

## Accessibility

Countdowns read as "5 days" plus a date, never colour alone; gate statuses are worded (`sale-gate-banner.tsx:23-38`). Lot ids are short and copyable; the lineage tree has a flat-list alternative. Units head, dozen, lb, mL with tabular figures. Gate panel is keyboard-reachable from the sale form with rows focusable in order, focus trapped and returned to the row on Escape (`action-dialog.tsx:166`). Reduced motion removes the countdown tick; the number remains (`global.css:216`). At 360 px board rows, passport lineage and gate panel stack with no overflow, row actions and remedies are 44 px targets, axe-clean on the sale gate and treatment dialog, and names match visible content.

## Player mental model and learnability

- **Prerequisites:** animals get sick, medicine has a waiting period, buyers test product.
- **Likely misconception:** a healthy-looking animal is saleable, or the buyer test is random luck. The withdrawal clock and lot lineage are the visible explanation.
- **First success:** waiting out a withdrawal and passing the buyer's test on a fully traced lot.
- **Teaching order:** treat → wait → trace → sell → evidence.
- **Safe practice:** practice mode; treatment previewed; no sale irreversible without the gate preview.

## Usability risks

- **Withdrawal missed because the sale does not name the herd** - prevention: gate matches lineage, passport names source herd; recovery: blocked sale explains which animal caused it.
- **Buyer test read as guaranteed** - prevention: read-only status separate from sale test; recovery: lot history explains the seeded result.
- **Processed lot loses its withdrawal** - prevention: inherited withdrawal on the finished good; recovery: block sale until clear.
- **Rejected lot retried forever** - prevention: quarantine state and next step; recovery: review, process further or dispose.
- **Test result assumed changeable by retrying** - prevention: "per lot, stable" copy; recovery: different outlet or lot.
- **Gate row disabled with no reason** - prevention: failing row stays visible with its remedy; recovery: remedy action on the row.
- **Missing withdrawal read as clear** - prevention: "not published — treat as active", never 0 days; recovery: link to treatment and label.
- **Pending sale read as settled** - prevention: "pending" until gate completes; recovery: ticket shows posted amount.

## Emotional experience and pacing

- **Before:** vigilance — animals and people depend on you.
- **During:** the care of treating well and the patience of waiting.
- **After:** relief when a test passes; resolve when a lot is rejected.
- **Peak and ending:** a clean chain audit after a difficult treatment is the peak; the season summary with every lot accounted for is the ending. Remove arbitrary rejection: every failed test has a readable cause.

## Juice and feedback moments

- **Withdrawal ends** (level 2): chip turns to "clear", sale gate unlocks; reduced motion: static change; sound: soft tick, opt-in.
- **Buyer test passes** (level 3): ticket settles with a worded "pass" and cash posts; reduced motion: final ticket; sound: warm chime, opt-in.
- **Chain audit clean** (level 2): evidence rows read complete, audit card seals; reduced motion: static seal; sound: none.

## Open questions

- How graphic should treatment and rejection be for a student audience, given the gate is currently clinical text?
- How much lineage should the passport show before the chain tree becomes noise?
- Should the seeded buyer test ever be previewable as a risk estimate, or never — the gate currently gives no hint at all?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Every blocked sale names reason, days remaining and enabling action.
- [ ] The passport shows source herd/field, processing steps and inherited withdrawal.
- [ ] Every outlet enforces the same gates in the same order.
- [ ] The buyer's test is never previewed as a guaranteed outcome.
- [ ] Missing evidence is priced or surfaced with a rework path.
- [ ] A rejected lot stays visible with quarantine state and next step.
- [ ] No raw tool name, engine id or JSON on board/passport/gate.
- [ ] Dose and quantity are bounded by label and lot, unit-labelled and defaulted; scope states head count.
- [ ] Withdrawal, quarantine and origin sit beside every choice; seeded test never shown as a number.
- [ ] A sale ends in an in-dialog receipt; a test names it: a lot under withdrawal cannot pass the gate and the refusal links to its treatment.

## Core dependencies (out of scope)

- Residue test seeding, withdrawal periods and overdose extension are engine rules.
- Traceability matching, lot lineage and finished-good gates are engine authority.
- Livestock sale gates, processor queues, inspection downgrades and settlement are engine/Night truth.
- Values the engine does not publish keep an honest unavailable state instead of a UI estimate.
