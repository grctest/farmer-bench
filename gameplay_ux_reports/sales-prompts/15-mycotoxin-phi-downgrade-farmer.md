# Mycotoxin and PHI downgrade - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/15-mycotoxin-phi-downgrade-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - PHI, wet-holding and sample-grade facts appear on lots and spray-label records and the engine prices a PHI breach, but there is no PHI clock on the field or the harvest dialog, no mould-risk card with a time estimate and two actions, no traceability checklist, and the residue-test result offers no next-step path.

## What the prompt asks for

- The pre-harvest interval as a visible clock on the field, the harvest dialog and the calendar.
- Wet holding taught as a mould risk with a time component, not a vague warning.
- The path from a compromised lot to a real consequence: sample grade, residue failure, buyer rejection or a price penalty.
- Prevention levers: wait to harvest, aerate or dry, divert to feed, test before selling.
- Traceability as a checklist that matters at the buyer gate, with missing documents named.
- A recovery route: retest, clean, appeal, insurance claim or a different buyer.
- A PHI countdown chip, a wet-bin risk card, rejection notices in the Inbox, and a compliance panel per lot.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| PHI visible before spraying | partial | partial | no | Spray-label records list `PHI` days in the Crop desk (`components/game/crop-desk.tsx:508-557`) from `labelChecks` (`game/input-plan.ts:553-594`); the pest desk shows window facts (`pest-desk.tsx:55,226,967`). |
| PHI clock with applied date and countdown | no | no | no | No applied-day/earliest-harvest projection; the field map has no PHI tag (`farm-board.tsx`). |
| PHI warning in the harvest dialog | no | no | no | Harvest hint is generic (`game/hints.ts:13-14`); a breach silently stamps sample grade (`crop-completion-harvest.ts:643-668,1334`). |
| PHI consequence shown | partial | partial | no | `phiViolated` on the lot shows a `PHI` marker and `PHI violated` line (`market-depth.tsx:123-125`, `lot-quality.ts:172-179`). |
| Wet-holding risk with time | partial | no | no | `wetHoldingHours`/limit gauge (`lot-quality.ts:157-171,261-270`); passport wet-holding row (`lot-quality.ts:435-437`); no days-to-risk. |
| Mould risk telegraphed | partial | no | no | `mycotoxinRiskIndex` line and gauge (`lot-quality.ts:149-156,292-300`); storage flags (`storage-desk.tsx:189-204`); sample-grade badge (`market-depth.tsx:120-122`). |
| Two concrete actions from the risk card | no | no | no | Flags are text only; actions live in the action catalog, not next to the risk (`storage-desk.tsx:191-204`). |
| Traceability checklist | partial | no | no | A single boolean prints `Traceability: incomplete` (`lot-quality.ts:188-190`); no document list. |
| Residue test | partial | partial | no | `run_residue_test` exists (`tools/registry/food-safety-residue-lab.ts:55`); result surfaces only as Inbox text (`journal-panel.tsx:281-344`) or preview details. |
| Rejection letter with next steps | partial | partial | no | Buyer rejection arrives as Inbox text (`inbox-card.tsx`); no structured letter or route buttons. |
| Compliance panel per lot | no | no | no | No component groups PHI, moisture, traceability and residue status. |
| Empty state | no | no | no | No compliance surface at all to hold one. |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview or transcript covers part of it; no = nothing in that mode.

## Gaps

- PHI is a label fact, not a clock: `labelChecks` reads the interval from records (`input-plan.ts:553-594`) but there is no applied date, no earliest harvest day, no countdown and no field-map tag.
- The harvest dialog never mentions PHI. The breach is priced at harvest with a comment that says so ("Free will, priced", `crop-completion-harvest.ts:643-668`) and the lot is stamped `sample` (`:1334`), so the first warning a student gets is on the sale ticket.
- Wet holding is a ratio, not a risk: the lot shows `12h / 24h` (`lot-quality.ts:157-171`) but nothing says what happens next, when, or what to do about it.
- The mould index is a number with an "inspection recommended" reason (`lot-quality.ts:149-156`); it is never explained as a function of moisture, temperature and hours held, which is the actual lesson.
- Traceability is one boolean (`observe-views.ts:946-947`); the missing documents are not named, and the buyer gate does not show them before the sale.
- A residue test is a generic tool call; its result is prose in the Inbox with no measured value, limit, lab, date or cause card.
- There is no per-lot compliance panel and no empty state, so a clean farm has no "all clear" surface to teach what is being watched.
- The recovery routes (retest, clean, appeal, feed diversion, insurance) exist as scattered tools but no rejection letter links to them.

## Proposed UX

- **Field compliance strip** in the Field desk and on the field card: `PHI clear` or `Harvest opens in 3 days (day 48) · sprayed day 45 with <product>`, plus a small `PHI` tag on the map tile. The strip links to the spray record that set the clock.
- **Harvest guard** in the harvest action dialog: if the field is inside PHI, a guard panel states the remaining interval and the consequence in plain words ("the lot will be graded sample and docked at the elevator"), with `Wait` (keeps the field standing and notes the risk) as the primary and `Harvest anyway` behind an explicit confirmation that shows the expected haircut.
- **Spray dialog** shows the PHI end date against the expected harvest window when both are known, so the collision is visible before the spray, not after.
- **Wet-bin card** on the storage lot: moisture, temperature, hours held / limit, a risk word plus a days-to-risk estimate, and exactly two actions: `Aerate or dry` and `Sell or divert now`, each with its cost preview.
- **Compliance panel** per lot (a compact card in the Storage or Market desk): a checklist - PHI clear, moisture safe, traceability complete, residue test current - each row a status word, the reason and a fix link; incomplete rows name the document, not "incomplete".
- **Residue test result card**: pass or fail, measured value, limit, lab, date, and on fail the likely cause plus `Retest`, `Divert to feed`, `Appeal`, `Alternate buyer` buttons.
- **Rejection letter** as a record: buyer, lot, reason, allowed next steps with dates, and one button per route.
- **Empty state**: "No compliance holds. Keep bins dry and respect spray intervals." with the three things being watched as one-line definitions.

Primary flow: field card (PHI clock) -> spray or wait -> harvest guard -> wet-bin risk card -> dry/aerate or divert -> traceability checklist -> residue test -> result card (pass, or fail with routes) -> buyer response on the settlement.

## Data and server needs

- Project a `phi` record per field: product, applied day, interval days, earliest harvest day, days remaining, and the source spray work order. The engine already scans completed spray orders at harvest (`crop-completion-harvest.ts:643-668`); the same read belongs in the observation.
- Add PHI status to the harvest preview details so the dialog can warn before commitment.
- Expose traceability required-versus-present documents per lot; today only `traceable` and `provenanceLotId` are projected (`observe-views.ts:946-947`).
- Project a mould-risk estimate with its inputs (moisture, temperature, hours) and a days-to-risk field once the engine model exists; keep the current index as the honest fallback.
- Add residue test records with value, limit, lab, day and outcome, and surface them as a desk or record kind.
- Structure buyer rejection notices (buyer, lot, reason, allowed routes) rather than free text.
- Keep compliance thresholds and buyer acceptance rules server-side.

## Accessibility

- The countdown is text plus a date (`opens in 3 days · day 48`), never a colour-coded bar alone.
- Mould risk is a word plus a number plus a meter; the meter is a native progress element with `aria-valuetext` (`game-ui.tsx:77-85`).
- Document checklists are keyboard navigable and every status is a word; no icon-only rows.
- Rejection letters are prose with headings and a next-action list, not a table of codes.
- Reduced motion disables the meter pulse; the risk word and number remain.
- The PHI tag on the map has a text alternative in the field list and is not the only carrier.

## Player mental model and learnability

- **Prerequisites:** the student has sprayed a field and knows a product has a label.
- **Likely misconception:** the PHI is a suggestion, or wet grain is fine as long as it is cool. The PHI clock must appear on the harvest dialog, and the wet-bin card must show mould risk with a time component and the two actions.
- **First success:** see the PHI countdown, harvest after it clears, then run a residue test and read a pass with the limit shown.
- **Teaching order:** PHI in the spray lesson -> harvest timing -> wet-holding risk -> the traceability checklist -> the test and the rejection or appeal path. The appeal path is taught only after a real failure.
- **Safe practice:** the compliance panel is read-only, waiting and aerating are reversible choices with a risk note, and a `Practice, unranked` run lets a student harvest inside PHI and see the priced consequence without a ranked loss.

## Usability risks

- **Harvesting inside the PHI window** - prevention: the harvest dialog states the remaining interval and the consequence, and the field shows the clock; recovery: `Wait` keeps the field standing with the risk note, and the lot's PHI marker explains a breach after the fact.
- **Selling without traceability complete** - prevention: the checklist names each missing document and where to file it, and the buyer gate lists what is missing before the sale; recovery: the sale is blocked or clearly priced, with the fix linked.
- **Treating a failed test as the end** - prevention: the rejection letter lists retest, clean, appeal, alternate buyer and insurance; recovery: each route starts from the letter with its cost and wait.
- **Trust risk - the mould index read as a grade** - prevention: the index is labelled a risk indicator, the settled grade on the ticket is separate, and the sample-grade row names the cause; recovery: the ticket and the notice attribute the downgrade to wet holding or PHI.

## Emotional experience and pacing

- **Before:** caution - the sprayer was out last week and the grain is a little wet.
- **During:** responsibility, with the clock and the checklist doing the worrying so the player does not have to hold it in memory.
- **After:** either a clean pass or a fair path back from a failure.
- **Peak and ending:** the residue test result is the peak; the buyer's response on the settlement is the ending. Remove shame - a failure is attributed to a cause, not to the player.

## Juice and feedback moments

- **PHI countdown** (level 1): the chip counts days and shows the date, with a single text change per day; reduced motion: text only; sound: none.
- **Mould-risk meter** (level 1): the word, number and meter move as days held rise; reduced motion: text and number; sound: none.
- **Residue test result** (level 3 at the first test, level 2 thereafter): pass or fail lands with the measured value and the limit; reduced motion: final result; sound: none - a failure must never sound celebratory.
- **AI cockpit compliance decision** (level 0-1): the model checking PHI and choosing to delay or divert appears as static chips with the `AI` autonomy label; no alarm, no celebration; sound: none.

## Open questions

- Do students plan spraying around harvest, or is the PHI only noticed at the combine?
- Is a wet-bin risk card enough to prompt aeration, or does it need a full cost comparison?
- Should an appeal ever succeed? A deterministic outcome may teach more than a random one.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The PHI clock is visible before spraying and before harvesting.
- [ ] A wet-held lot shows a mould-risk estimate and two concrete next actions.
- [ ] A residue failure or a grade downgrade visibly changes the buyer's response and the settlement.
- [ ] Traceability gaps are named individually with a fix for each.
- [ ] The same seed produces the same mould risk, test results and buyer responses.

## Core dependencies (out of scope)

- The mould and mycotoxin risk model, and whether it changes grade or payment.
- PHI enforcement at harvest and the residue-test outcome model.
- Whether traceability completeness gates buyer acceptance or is advisory.
- Grade discount tables and buyer acceptance rules.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - PHI is a label fact, not a clock: `labelChecks` reads the interval from records (`input-plan.ts:553-594`) but there is no applied date, no earliest harvest day, no countdown and no field-map tag.
  - The harvest dialog never mentions PHI. The breach is priced at harvest with a comment that says so ("Free will, priced", `crop-completion-harvest.ts:643-668`) and the lot is stamped `sample` (`:1334`), so the first warning a student gets is on the sale ticket.
  - Wet holding is a ratio, not a risk: the lot shows `12h / 24h` (`lot-quality.ts:157-171`) but nothing says what happens next, when, or what to do about it.
  - The mould index is a number with an "inspection recommended" reason (`lot-quality.ts:149-156`); it is never explained as a function of moisture, temperature and hours held, which is the actual lesson.
  - Traceability is one boolean (`observe-views.ts:946-947`); the missing documents are not named, and the buyer gate does not show them before the sale.
  - A residue test is a generic tool call; its result is prose in the Inbox with no measured value, limit, lab, date or cause card.
  - There is no per-lot compliance panel and no empty state, so a clean farm has no "all clear" surface to teach what is being watched.
  - The recovery routes (retest, clean, appeal, feed diversion, insurance) exist as scattered tools but no rejection letter links to them.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
