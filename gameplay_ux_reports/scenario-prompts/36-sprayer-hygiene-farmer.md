# Sprayer-hygiene farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/36-sprayer-hygiene-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Largely supported on the read side, partial on the workflow.** The Sprayer care card is one of the most honest surfaces in the tree: registered machines with tank residue by mode of action, a written changeover requirement, cleanout cost and labour, stored product with shelf life and efficacy, pollinator notices with days remaining and an explicit "Expired — notify again", a label pre-flight with crop stage, rate, buffer, plant-back and block reasons, and a rinsate drawer that names the legal cost and the illegal fine with detection probability — and even says "Not published" for litres on hand (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:104-160`, `163-253`, `256-296`, `298-369`). The gaps are workflow-shaped: no step-by-step changeover wizard, no application ticket with per-line settled/estimate markers and "Spray another field", and no priced-advisory accept/decline inside a spray dialog. The player can see every risk; they cannot yet walk the cleanout-to-application ritual the prompt describes.

## What the prompt asks for

- Equipment desk with Sprayer care card, Changeover wizard, Rinsate drawer, Apiary panel, Label-check sheet, Application ticket and suggestion cards.
- Register sprayers, track loaded product and tank residue by mode of action; clean changeovers before switching loads, with cost shown before the button enables.
- Legal rinsate disposal as the default, illegal path visually distinct with detection risk and a second confirm; pending records kept until paid.
- Pollinator notices valid for 30 days, with days remaining and no coverage after expiry.
- Label checks (crop, stage, rate, buffer, wind, re-entry, PHI, plant-back, resistance) each pass/advisory/block with a plain reason; advisory cuts priced and accepted or declined.
- Application ticket with field, product, rate, acres, cost, efficacy, residue after and standing, each line settled or estimate.
- Neighbour standing: drift events, complaints and trend; no hidden fines.
- Pickers with context; rate bounded by the label range with L/ac chip; in-dialog spray receipt with repeat; deal visible before commitment.
- Keyboard focus trap through wizard and dialog, non-colour states, tabular units, text-mode label sheet, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form, a flat fact or a raw slice; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sprayer care card / register | yes | partial | no | Card with empty state and register verb `src/_astro/src/components/game/sprayer-hygiene-card.tsx:33-55`, `77-102`. |
| Tank residue by mode of action | yes | partial | no | Residue badge, mode and last cleanout `src/_astro/src/components/game/sprayer-hygiene-card.tsx:110-157`. |
| Changeover requirement + cleanout cost shown first | yes | partial | no | Changeover badge, cost/labour/water and "Clean · cost" button `src/_astro/src/components/game/sprayer-hygiene-card.tsx:131-155`. |
| Step-by-step changeover wizard | no | no | no | No changeover wizard component; machine-care wizard covers care generally `src/_astro/src/components/game/machine-care-wizard.tsx:29-97`. |
| Stored product: quantity, shelf life, efficacy | yes | partial | no | Storage section with L, expiry day, days-left and efficacy × `src/_astro/src/components/game/sprayer-hygiene-card.tsx:256-296`. |
| Rinsate legal path / illegal consequence | yes | partial | no | Rinsate drawer with legal cost, fine, detection probability and "Not published" litres `src/_astro/src/components/game/sprayer-hygiene-card.tsx:349-369`. |
| Pollinator notices + validity | yes | partial | no | Notices with days remaining, expired badge, notify button and bloom alerts `src/_astro/src/components/game/sprayer-hygiene-card.tsx:298-347`. |
| Label-check sheet (stage, rate, buffer, plant-back, block) | yes | partial | no | Label pre-flight with reasons `src/_astro/src/components/game/sprayer-hygiene-card.tsx:163-253`. |
| Every row pass/advisory/block with reason | partial | partial | no | Block reasons shown `248-252`; no per-row pass/advisory table or priced advisory accept/decline. |
| Spray application + ticket | partial | partial | no | Generic spray action form; program wizard checklist `src/_astro/src/components/game/program-application-wizard.tsx:93-140`; no application ticket. |
| Neighbour standing / drift / complaints | partial | partial | no | Bloom alerts on card `sprayer-hygiene-card.tsx:328-336`; neighbour complaint chains `src/_astro/src/game/chain-plan.ts:470-545`. |
| Suggestion card ("residue incompatible — clean first") | partial | partial | no | Suggestions engine exists `src/_astro/src/game/suggestions.ts:217-222`; no sprayer-specific card. |
| In-dialog spray receipt with "Spray another field" | partial | partial | no | Shared receipt and `Do another` `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`. |
| AI spray view (calls, residue/cash deltas, codes) | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / units / 360 px / reduced motion | partial | partial | n/a | Native buttons, worded badges, `tabular-nums`; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No changeover wizard.** The card states the requirement and price (`sprayer-hygiene-card.tsx:131-155`) but the actual "previous load → cleanout → next load" flow is a single button that opens a generic form; there are no one-screen-per-step states or a cost line that gates the clean button.
- **No application ticket.** There is no settled/estimate-marked ticket with field, product, rate, acres, efficacy, residue after and standing; the spray ends in the shared receipt (`action-dialog.tsx:492-506`) with no hygiene-specific lines.
- **No priced advisory accept/decline.** The card lists block reasons (`sprayer-hygiene-card.tsx:248-252`) but no advisory cut appears as a number the player accepts or declines inside the spray dialog.
- **Rate unit differs.** The card renders rate in `lb/ac` (`sprayer-hygiene-card.tsx:178-182`) while the prompt specifies L/ac and a label range under the field; the generic form owns the real bounds.
- **Illegal path is informational, not a confirmed choice.** The fine and detection probability are printed (`sprayer-hygiene-card.tsx:363-367`) but there is no second-confirm flow or pending-disposal list on the card.
- **No standing trend panel.** Complaint chains exist in `chain-plan.ts:470-545` but not beside the sprayer card as "drift events, complaints, standing".
- **IDs on the surface.** Machine, field and apiary ids render in `font-mono` (`sprayer-hygiene-card.tsx:115`, `267`, `312-313`).

## Proposed UX

Keep the Sprayer care card as the hub; promote it to a compact Equipment-desk tab with the four prompt surfaces as sections/drawers — no new desk.

- **Sprayer header:** machine name (not id), residue chips by mode of action, stored product, notice badges, field REI/PHI and the next legal action — already largely present (`sprayer-hygiene-card.tsx:77-102`).
- **Changeover wizard:** reuse the existing `ChoreWizard` step model (`machine-care-wizard.tsx:57-97`) for previous load → cleanout → next load, with the cleanout cost appearing before the clean button is enabled and focus trapped/restored. The card's existing cost line feeds the wizard preview.
- **Label-check sheet:** turn the pre-flight `dl` (`sprayer-hygiene-card.tsx:163-253`) into a table with pass/advisory/block and a plain reason per row; priced advisories appear as a number with Accept/Decline, a block names the rule and suggests the nearest legal alternative. Keep a text-only mode and copyable ticket.
- **Rinsate drawer:** keep the legal-paid default and the printed illegal consequence; make the illegal option a visually distinct control requiring a second confirm that restates the contamination, and add a "pending" list for records that cannot yet be paid.
- **Apiary panel:** keep days remaining and "Expired — notify again" (`sprayer-hygiene-card.tsx:298-347`); add a one-tap renotify with today's date capped at bloom.
- **Application ticket:** reuse the shared receipt (`action-dialog.tsx:492-506`, `1129`) with hygiene lines labelled settled/estimate and "Spray another field".
- **Standing:** surface complaint-chain causes (`chain-plan.ts:470-545`) beside the card as a short trend line; no celebration for a neutral standing.
- **Suggestion:** add a "Tank residue incompatible with next product — clean first" card using the suggestion pattern (`suggestions.ts:217-222`).
- **Mode fit:** Guided Farm at juice 2 (a clean bloom spray at 3); Manual at level 1 with the same table; AI cockpit at 0–1 with tool, residue/cash delta and rejection code.

## Data and server needs

- Publish per-row label verdicts with plain reasons and priced advisories; expose the label range for rate so the field can show min/max/default inline.
- Publish litres on hand if the engine has it; otherwise keep the current "Not published — the engine records disposal records, not a tank volume" copy.
- Publish notice coverage days and an explicit expired marker; publish standby contamination after an unclean override.
- Publish application-ticket lines as settled/estimate and the standing trend from complaint records.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects seeds; product, notice and standing facts are safe to display.

## Accessibility

Full keyboard path: map → Equipment desk → sprayer card → wizard step → dialog → confirm, focus trapped and restored (`action-dialog.tsx:166`). No colour-only states: residue, expiry, buffer and REI each carry an icon and a word (the card already does this at `sprayer-hygiene-card.tsx:87-100`, `317-323`). Units L/ac, L, ppm, days, mph, $ with tabular figures. The label sheet is a table with a text-only mode; the ticket copies as plain text. Reduced motion disables the tank-drain animation; the count is final (`global.css:216`). At 360 px wizard, sheet and drawer stack with no overflow, buttons are 44 px targets, and label rows are named by their visible text ("Buffer: pass — 30 ft from water, 50 ft required"). Axe-clean on the wizard and spray dialog.

## Player mental model and learnability

- **Prerequisites:** sprayers carry product; some products do not mix; labels set limits; neighbours notice drift.
- **Likely misconception:** a clean-looking tank is a clean tank. Show residue by product, not just "empty", and make cleaning a paid, timed step.
- **First success:** spraying one field with every label row green and reading the ticket.
- **Teaching order:** label sheet → changeover → rinsate → pollinator notice → resistance.
- **Safe practice:** practice mode with a benign product; a spray previewed and cancellable; an illegal rinsate choice rehearsed only in a labelled trial where the consequence is shown, not posted.

## Usability risks

- **Unclean override taken by accident** - prevention: never a default, names the contamination, second confirm; recovery: contamination appears on the card with its causing application.
- **Expired notice trusted** - prevention: days remaining and no coverage after expiry; recovery: renotify on the same panel.
- **Label block read as a bug** - prevention: each row states the rule in plain words; recovery: sheet suggests the nearest legal alternative.
- **Stored quantity trusted as real inventory** - prevention: label it a storage record and show source; recovery: purchasing is the only way to add stock.
- **Illegal rinsate taken by default** - prevention: legal paid path is default, illegal option distinct with detection risk and second confirm; recovery: legal record stays pending.
- **Blocked spray hides which row blocked it** - prevention: button disabled with the blocking row named under it; recovery: fix path linked.
- **Pending disposal read as done** - prevention: show "pending", never "disposed"; recovery: pending list keeps it until payment posts.

## Emotional experience and pacing

- **Before:** careful responsibility — a machine and a jug.
- **During:** steady, methodical satisfaction — clean, check, apply, log.
- **After:** relief and quiet pride when standing stays neutral and no fines post.
- **Peak and ending:** a bloom spray with valid notice, met buffer and clean ticket is the peak; season compliance summary is the ending. Remove dread of hidden penalties: every risk is visible before it can happen.

## Juice and feedback moments

- **Changeover completes** (level 2): residue chips clear one by one, tank reads "clean to load"; reduced motion: chips switch instantly; sound: short rinse, opt-in.
- **Label sheet goes green** (level 1): each row ticks with its rule name, no colour alone; reduced motion: static ticks; sound: none.
- **Application ticket settles** (level 2): cost and efficacy lines settle in order; reduced motion: final lines; sound: soft atomizer puff, opt-in.
- **Neighbour standing holds** (level 3): season-end card shows a stable line and clean-application count; reduced motion: static card; sound: none.

## Open questions

- Is the illegal rinsate option educational when shown, or does it invite the wrong choice — and does the current printed fine already answer that?
- Should pollinator notices be automatic for known apiaries with the player only confirming?
- How much mode-of-action rotation belongs here versus the weed program, given both surfaces already show mode-of-action data?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Every label row shows pass/advisory/block with a plain reason before spraying.
- [ ] The unclean override is never a default and states the contamination consequence.
- [ ] Pollinator notices show validity and cannot cover a bloom spray after expiry.
- [ ] Rinsate disposal separates legal from illegal and keeps pending records.
- [ ] Stored product shows quantity, shelf life and efficacy, never pretending to be purchased stock.
- [ ] No raw tool name, engine id or JSON on card/wizard/ticket; entities are named.
- [ ] Rate and litres fields are bounded, unit-labelled and defaulted; out-of-range errors at the field.
- [ ] Residue, notice validity and REI/PHI sit beside each choice; estimate efficacy distinct from settled ticket.
- [ ] A spray ends in an in-dialog receipt; a test names it: incompatible residue cannot reach confirm until cleanout is paid.

## Core dependencies (out of scope)

- Label rules, buffer math, drift deposition and resistance factors are engine authority.
- Sprayer-hygiene state (residue, contamination, notice coverage) and its costs are engine models.
- Neighbour complaint risk, inspection outcomes and fines are engine/Night rules.
- Pesticide catalog prices and storage efficacy curves are catalog/engine truth.
