# Pivot, water right and field seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — the seam exists but its language is not player-facing.** `IrrigationPassWizard` renders a preview with exactly the three check rows the prompt names — `Machine`, `Water right`, `Field` — plus a fourth `Water service` row and a read-only `Water budget` strip (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:326-428`), and the settled-receipt block repeats volume, kWh and cents (`:429-467`). Pivot uniformity, right renewal, expiry and curtailment are projected in `water-plan.ts` (`waterServiceView` at `:928-1030`, `rightRenewal` at `:548-620`, `rightExpiryNotice` at `:632-646`, `zoneFactors` at `:758-835`). But the check cards signal with `tone` colour (`success`/`muted`/`warning`) rather than a text `pass`/`blocked`, a block is rendered as a raw `nextRejectionCode` (`irrigation-pass-wizard.tsx:375-383`), the enabling actions (`Service`, `Renew`) are not on the check cards, and the failed-pass card is an inline `role="alert"` rather than a persistent, recoverable card with one button per blocker (`:485-495`). The "three lights turning green together" fantasy is one text-label change away, but not there yet.

## What the prompt asks for

- Show one irrigation pass as the meeting of three things: machine, water right and field.
- Prevent silent waste: a broken pivot, expired right or saturated field blocks the pass with a reason.
- Make the field's water budget a read-only truth: limit, used and last event, never editable here.
- Apply zone factors once and show the per-zone result in the receipt.
- Recover from a failed pass: the failure stays visible and the next valid action is offered.
- Guided Farm `Irrigate` action, `Pivot` chip, failed-pass card in inbox; Manual Water tools and field budget strip; AI cockpit pass view with three checks, settlement and refusal.
- Check cards showing pivot id/condition/uniformity, right id/source/remaining ML/expiry, field soil-water band; amount slider and zone table; preview with mm, litres, kWh, cents, field water after and binding limit.
- Service pivot, inspect pivot, renew right, set zone factors, replant after lost stand.
- Deal line on confirm; receipt with settled numbers, per-zone applied and a `settled` label.
- Accessibility: check cards announce `pass`/`blocked` as text, traffic-light states carry word + icon, tabular zone tables, reduced motion, plain language, 360 px, 44 px, axe-clean.

## Current UX support

Legend: **yes** = end to end; **partial** = a projection or form exists but the decision-critical piece is missing; **no** = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Three check cards in one dialog | partial | yes | no | `Machine`, `Water right`, `Field` preview rows with tone only (`irrigation-pass-wizard.tsx:330-344`) |
| Each card states pass/blocked as text | no | no | no | No `pass`/`blocked` words; `tone` is the carrier (`irrigation-pass-wizard.tsx:331-344`) |
| Broken pivot blocks with named pivot | partial | partial | no | Uniformity gauge + clog risk (`water-desk.tsx:1623-1635`); refusal via raw code (`irrigation-pass-wizard.tsx:375-383`) |
| Water right remaining ML, expiry, renewal action | partial | yes | no | `rightRenewal`/`rightExpiryNotice` projections (`water-plan.ts:548-646`); budget strip text (`irrigation-pass-wizard.tsx:294-320`) |
| Field soil-water band, saturated/wilting note | partial | yes | no | Soil water gauge with wilting/field-capacity markers (`field-desk.tsx:1233-1250`); field check row (`irrigation-pass-wizard.tsx:341-344`) |
| Read-only water budget strip | partial | yes | no | "Water budget" text block with last pass day (`irrigation-pass-wizard.tsx:299-320`); no lock icon |
| Amount slider bounded by deliverable mm | partial | partial | no | Depth number input default 12 (`irrigation-pass-wizard.tsx:608-630`); no binding-limit name under track |
| Zone factors applied once, per-zone in receipt | partial | yes | no | Zone table and per-zone soil-water list (`irrigation-pass-wizard.tsx:636-710,455-465`); `zoneFactors` at `water-plan.ts:758-835` |
| Preview with mm, litres, kWh, cents, after | yes | yes | no | Estimate lines labelled `estimate` (`irrigation-pass-wizard.tsx:394-423`) |
| Deal line on confirm button | no | no | no | Confirm label is "Open irrigation form" (`irrigation-pass-wizard.tsx:547`); deal line not on button |
| Receipt with `settled` label and per-zone applied | partial | partial | no | Settled-receipt block from `irrigationSettlement` (`irrigation-pass-wizard.tsx:429-467`); no per-pass settled label |
| Failed pass stays visible with one fix button per blocker | no | partial | no | Inline `role="alert"` with code (`irrigation-pass-wizard.tsx:485-495`); no `Service`/`Renew`/`Wait` buttons |
| AI pass view highlighting the missed check | no | no | no | Decision trace groups tools (`decision-trace-panel.tsx:230-232`) but no pass view |

## Gaps

- **Check cards carry colour, not words.** `PreviewPanel` lines use `tone: 'success' | 'muted' | 'warning'` (`irrigation-pass-wizard.tsx:330-344`); the prompt requires `pass`/`blocked` announced as text with an icon. A colour-blind or screen-reader player cannot tell which check failed.
- **The enabling actions are absent.** The `Machine` and `Water right` rows have no `Service`, `Inspect` or `Renew` buttons; the remedy link mechanism already exists in `SaleGateBanner` (`sale-gate-banner.tsx:59-65,116-127`) but is not reused here.
- **The block is a raw code.** `Engine gate` and the service card print `nextRejectionCode - nextRejectionReason` (`irrigation-pass-wizard.tsx:380`, `water-desk.tsx:1616`); the prompt wants a sentence naming the pivot/right/field.
- **Budget strip lacks the read-only affordance.** It is plain text (`irrigation-pass-wizard.tsx:299-320`) with no lock icon or "renewed at the water-right desk" hint, so a player may try to edit it.
- **Amount is a stepper, not a bounded slider.** Depth input defaults to 12 with `min`/`max` not tied to deliverable mm (`irrigation-pass-wizard.tsx:608-630`); the binding limit is not named under the track.
- **No deal line and no receipt stage.** Confirm is "Open irrigation form" (`:547`) and the settled block is a footer, not the shared `ChoreWizard` receipt stage (`game-flows.tsx:216,295,316`).
- **Failed pass is not persistently recoverable.** The alert (`:485-495`) names a code, not a blocker, and offers no `Service pivot`/`Renew right`/`Wait`/`Repair burst`/`Replant field` buttons.
- **Raw ids on the surface.** Machine/zone/position ids render in `font-mono` (`irrigation-pass-wizard.tsx:459`, `water-desk.tsx:1566-1568`); `entity-options.ts:141-156` appends ids to picker labels.

## Proposed UX

- **Pass dialog** built on `IrrigationPassWizard` + `ChoreWizard`: header with human field name and crop stage; three stacked check cards, each with a word + icon + colour — `Machine: pass — pivot 1, uniformity 92%` / `Water right: blocked — expired day 220` / `Field: pass — moist, 38% capacity`. Each card carries its enabling button (`Service`, `Inspect`, `Renew`, `Check drainage`) enabled only when it can help; reuse `SaleGateBanner`'s remedy-button pattern.
- **Amount and zones:** slider bounded by the pass's deliverable mm with the unit beside it and the binding limit named under the track ("Well capacity 14 mm today"); zone table with `Zone`, `acres`, `factor`, `mm`, `litres` and the capped total stated, not silently truncated (`water-plan.ts:758-835`).
- **Read-only budget strip:** "Limit 25 ML | Used 12.4 ML | Last pass day 148" with a lock icon and a tooltip pointing to the right-renewal desk — the current text block (`irrigation-pass-wizard.tsx:299-320`) becomes visibly non-editable.
- **Deal line on Confirm:** "14 mm — 52,400 L — 88 kWh — 1,102¢ — right 11.2 ML left after."
- **Receipt stage:** settled numbers with a `settled` label and per-zone applied, `Irrigate again`/`Done`, announced politely; the journal link holds the same values. Replace the static footer (`:429-467`) with the shared receipt stage (`game-flows.tsx:295`).
- **Failed-pass card:** persistent, with the exact blocker in a sentence, the state left behind (no water, no energy, no right consumed) and one button per fix: `Service pivot`, `Renew right`, `Wait`, `Repair burst`, `Replant field`. The documented lost-stand case is stated plainly.
- **Empty state:** "This field has no pivot yet. Build one in the Shop to irrigate by machine."
- **Per mode:** Guided Farm gets the three-light first pass with a healthy pivot, fresh right and moist field; Manual keeps the water tools, zone factors and budget strip; the AI cockpit highlights the check the model missed when a pass is refused, with `humanizeTool` labels (`decision-trace-panel.tsx:48-50`) and no celebration.

## Data and server needs

- Publish per-check states as plain words plus values: `machineState: 'pass'|'blocked'|'not-measured'`, `rightState`, `fieldState`, each with a human label, a reason sentence and an `enablingTool` that the UI maps to an action — not a raw `nextRejectionCode`.
- Publish `deliverableMmLimit` and `bindingLimit` on the pass so the slider can clamp and name the binding constraint; publish `cappedZoneTotal` and which zones were reduced.
- Publish a per-pass settled receipt with per-zone applied, energy and right remaining; keep the budget strip read-only server state (`water-plan.ts:548-646` renewal/expiry projections are a good base).
- Publish a failed-pass state card with `blocker`, `stateLeftBehind` and fix actions; no raw code on the player surface.
- No privacy concern — farm water data; AI cockpit tool calls keep autonomy labels.

## Accessibility

- Keyboard path: Tab through the three check cards in order, then slider (arrows), zone table and Confirm; each `Service`/`Renew` is a reachable button; Escape closes back to the field card with focus restored (`action-dialog.tsx:166,264`).
- Traffic-light states always include a word and an icon; zone tables are real tables with headers; numbers use units and tabular figures (`lib/format.ts`).
- Reduced motion: no sprinkler animation, receipt appears at once (`global.css:216-218,263-264`); plain language for "uniformity", "wilting point", "zone factor" (reuse `glossary.ts`).
- At 360 px the three check cards and zone table stack into one column with no horizontal overflow; slider thumb and Confirm keep 44 px targets; axe-clean with the dialog open; check-card accessible names match visible text ("Water right, blocked, expired day 220").

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be watered by machine and that water is limited by a right.
- **Likely misconception:** a green field check means the pass will succeed. All three checks — machine, right, field — must pass, and the dialog must show which one is red in words.
- **First success:** complete a guided pass with a healthy pivot, fresh right and moist field, then read the receipt with litres, kWh and cents.
- **Teaching order:** three check cards → amount slider → zone factors → read-only budget strip → a failed pass and its recovery.
- **Safe practice:** the first pass is small and the field is moist, so the student cannot overdraw the right or waste energy.

## Usability risks

- **Trying to edit the budget strip** - prevention: read-only text with a lock icon and no input affordance; recovery: tooltip explains where the right is renewed.
- **Confirming with a zone total capped silently** - prevention: preview shows the capped total and which zones were reduced; recovery: adjust factors before confirming.
- **Retrying a failed pass without fixing the blocker** - prevention: card names the blocker and Confirm stays disabled with a visible reason; recovery: one button per blocker.
- **Receipt read as an estimate** - prevention: receipt repeats preview numbers with a `settled` label; recovery: journal link holds the same values.
- **A red check card with an invisible reason** - prevention: each blocked card says why in a sentence and keeps its action enabled only when it can help; recovery: failed-pass card repeats blocker and one fix button each.
- **A missing reading read as fine** - prevention: an unavailable value shows "not measured" and turns the card amber (`tone: 'warning'` is already used for Field at `irrigation-pass-wizard.tsx:343`); recovery: `Inspect pivot` or renewing the right refreshes it.
- **Confirm disabled with no face reason** - prevention: the button states "Blocked — water right expired" instead of only a `title`; recovery: `Renew right` sits beside it.

## Emotional experience and pacing

- **Before:** quiet competence when the three checks are green. **During:** focus on amount and zones, with a small sting when one check turns red.
- **After:** satisfaction at a settled receipt with no waste, and clarity when a pass is refused.
- **Peak and ending:** confirming a pass with all three lights green is the peak; the receipt is the ending. Remove the feeling of losing water to a broken pivot.

## Juice and feedback moments

- **Three checks turn green** (level 1): each card settles with its value, one after another; reduced motion: all at once; sound: none — one loud event at a time, no attention theft during the amount decision.
- **Pass receipt** (level 2): litres, kWh and cents count to settled values while the water bar rises; reduced motion: final values with a highlight; sound: sprinkler patter, opt-in.
- **Failed pass** (level 1): red card expands with the reason and next action; reduced motion: same; sound: none.
- **Service pivot** (level 1): uniformity gauge climbs back above 85%; reduced motion: instant; sound: none.

## Open questions

- Is the three-card stack read top-to-bottom as a checklist, or do students treat the red card as the only thing that matters?
- Should zone factors be visible on the first pass or withheld until the first multi-zone field?
- Is a lost stand after dispatch understandable as rare and documented, or does it feel unfair even with the replant offer?
- Which signal best carries "not measured" without making a healthy field look failed?

## Acceptance criteria

- [ ] A student can complete a pass from the field card without reading JSON or a tool name.
- [ ] The three checks (machine, right, field) are visible in one dialog and state `pass`/`blocked` as text.
- [ ] A broken pivot cannot apply water and the block names the pivot in a sentence.
- [ ] A saturated or below-wilting field is refused with a next action.
- [ ] The budget strip is clearly read-only with a lock icon.
- [ ] Per-zone factors are shown in preview and receipt and applied once; a capped total is stated.
- [ ] A failed pass leaves a persistent card with one recovery button per blocker.
- [ ] The pass appears in the journal/inbox and can be inspected; a refused pass changes nothing.
- [ ] No raw tool name, JSON, pivot/right id or rejection code appears on a player surface.
- [ ] Amount and zone factors are bounded, unit-labelled and defaulted, with the binding limit named.
- [ ] The pass ends on a receipt stage with settled numbers and per-zone applied; the deal line is on Confirm.
- [ ] At 360 px the dialog has no horizontal overflow, 44 px targets and axe-clean.
- [ ] A test names the broken-pivot case and that a missing reading never reads as `pass`.

## Core dependencies (out of scope)

- Feasibility gate order and rejection codes are engine rules; the UI must be given a plain reason sentence to show.
- Pivot uniformity, zone-factor caps and settlement math are engine calibration (`src/farmbench/engine/...`); the UI reads the resulting values.
- Soil-water response and crop yield effects are engine models; the budget view is engine state presented read-only.
- A per-check text state and a named blocker on failed passes must be published by the server before the UI can drop raw codes from the player surface; this report does not design that engine change.
