# Pivot, water right and field seam - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/water-07-pivot-irrigation-field-seam.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Guided irrigation wizard now stacks Machine / Water right / Field lines with a read-only budget strip and a live mm, litre, kWh and cent estimate, but the checks are reconstructed from partial client data (the field check is only trafficability), there is no zone table or per-zone receipt, and the engine's own `waterService` refusal block is projected but never rendered.

## What the prompt asks for

- Show one irrigation pass as the meeting of three things: the machine, the water right and the field.
- Prevent silent waste: a broken pivot, an expired right or a saturated field must block the pass with a reason.
- Make the field water budget a read-only truth: limit, used and last event, never editable here.
- Apply zone factors once and show the per-zone result in the receipt.
- Recover from a failed pass: the failure stays visible and the next valid action is offered.
- Provide a pass dialog with three check cards, an amount/zone section, a preview, a budget strip, a receipt and a failed-pass card.
- Warn on uniformity below 85%, an expiring right, a nearly used limit, saturation, wilting, an active burst and capped zone factors.
- Guide the first pass (healthy pivot, fresh right, moist field), then teach service, zones and the first failed pass.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pass dialog from a field | partial | partial | no | `irrigate` is a field-target action (`src/_astro/src/game/action-catalog.ts:125-133`); the field card lists targeted actions (`selected-entity.tsx:62-92`) and the Water desk opens the wizard (`water-desk.tsx:436-443, 457-464`; `irrigation-pass-wizard.tsx:351-374`) |
| Three check cards (machine, right, field) | partial | partial | no | The wizard builds three preview lines (`irrigation-pass-wizard.tsx:188-207`), but `machineOk` is action availability (`:180`), `rightOk` is limit/left only (`:181-184`) and `fieldOk` is trafficability only (`:185-186`); they render as `dl` rows, not cards (`game-flows.tsx:71-92`) |
| Broken pivot blocks the pass with a reason | no | partial | no | `inspect_pivot` reads/serviced uniformity (`farmbench/tools/registry/field-work.ts:501-562`); pivot service is `manage_water_ops action:pivot` (`water-operations.ts:215-255`); the Pivot panel shows uniformity only, with no Inspect or Service button (`water-desk.tsx:833-888`) |
| Water right: source, remaining ML, expiry, renew | partial | partial | no | Budget strip shows limit/used (`irrigation-pass-wizard.tsx:243-273`); renewal table shows days left and fee (`water-desk.tsx:733-825`; `water-plan.ts:494-566`); no renew button in the pass |
| Saturated / below-wilting refusal with a next action | no | partial | no | Engine gates return `SOIL_SATURATED` and `BELOW_WILTING_POINT` (`water-rights.ts:689-721`); the dialog never checks them and the wizard's field line only reads trafficability (`irrigation-pass-wizard.tsx:185-186`) |
| Burst pipe blocks the pass | partial | partial | no | Burst alert with a repair button on the desk (`water-desk.tsx:466-482`); winter warning in the wizard (`irrigation-pass-wizard.tsx:209-224`); `PIPE_BURST_ACTIVE` (`water-rights.ts:1091-1130`) |
| Read-only budget strip | yes | partial | no | `Limit · Used · Last pass day` plus a gauge (`irrigation-pass-wizard.tsx:243-273`); no lock icon or read-only affordance; the desk repeats it (`water-desk.tsx:501-517`) |
| Binding limit / engine rejection reason | no | partial | no | `waterService.nextRejectionCode/Reason` is projected (`observe-alerts.ts:3391-3429`; typed `observe.ts:911-940`) but no frontend file references it; plain sentences exist (`observe-alerts.ts:3097-3114`) |
| Zone table (zone, acres, factor, mm, litres) | no | no | no | `zoneFactors` returns per-field Kc/stress/soil water/stage weight, not zones (`water-plan.ts:687-754`; table `water-desk.tsx:1015-1080`); `set_variable_irrigation` takes a `rates` array (`crop-animal-expansion.ts:252-291`) and has no UI |
| Preview of mm, litres, kWh, cents | yes | partial | no | Estimates computed and labelled (`irrigation-pass-wizard.tsx:167-173, 275-324`; `water-plan.ts:250-285`); hours are computed (`water-plan.ts:261-262`) but not shown; no field-water-after or binding limit |
| Receipt with settled numbers | partial | partial | no | Generic `SettlementTicket` and waterfall in the action dialog (`action-dialog.tsx:264-303`; `game-flows.tsx:102-136`); no pass-specific receipt or journal link |
| Failed-pass card persists with recovery | no | no | no | The outcome banner lives only inside the dialog (`action-dialog.tsx:358-380`); the inbox is a text line (`journal-panel.tsx:281-343`) |
| Empty state "no pivot yet" | no | no | no | The wizard only says "No fields yet." (`irrigation-pass-wizard.tsx:381-383`); a missing pivot simply hides the gauge (`:511-519`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The three checks are not the engine's checks.** `waterService` already carries `status`, `nextRejectionCode`, `nextRejectionReason`, `pivotClogged`, `pivotUniformityPct`, curtailment and `enablingTool` (`observe-alerts.ts:3391-3429`), but the wizard re-derives a weaker version from action availability and two ML sums.
- **The field check is blind to the soil.** Saturation, wilting and a burst pipe are the three refusals the prompt names, and none appears in `irrigation-pass-wizard.tsx:185-186` even though the engine refuses them (`water-rights.ts:689-721`).
- **No per-zone story.** The slider applies one depth to the whole field (`irrigation-pass-wizard.tsx:429-454`); zone factors are a per-field table on the desk (`water-desk.tsx:1015-1080`) and variable-rate irrigation is only a raw `rates` array in Manual.
- **The budget strip can overstate the season total.** `capacityStatus` recursively sums every key matching `ml` across all records (`water-plan.ts:180-233`), so a right limit and a source limit can both land in one "Season water used" gauge; it is also not marked read-only.
- **The receipt is generic.** The preview is an estimate, but after dispatch the dialog keeps the same preview block; there is no settled receipt with the per-zone applied and the field water after (`action-dialog.tsx:249-382`).
- **Failures evaporate.** A refused pass leaves an outcome banner that disappears with the dialog; nothing pins the blocker to the field.
- **Pivot service and right renewal are not verbs in the pass.** They exist as separate tools (`water-operations.ts:215-255`; `buy_water_right` in the schema fallbacks) but the check cards have no buttons.
- **No field-card water summary.** The field card shows crop, stage and acres only (`selected-entity.tsx:13-42`); there is no pivot chip, soil-water band or right chip.

## Proposed UX

- **Field card water strip:** `Pivot 82% · Right 12.6 ML left · Soil 41 mm` as three small chips with icon + word, each opening the pass dialog focused on that check.
- **Pass dialog** (opened from `Irrigate`):
  - Header: field, crop, stage, mode badge.
  - Three stacked cards, each `Pass` (green check + value) or `Blocked` (red icon + one sentence + one fix button): **Machine** (`PIV-3 · uniformity 82% · clogged` + `Inspect`, `Service`), **Water right** (`WR-F2 · river · 12.6 of 25 ML · expires Y3` + `Renew`), **Field** (`soil 41 mm of 90 mm capacity · saturated` / `below wilting` + `Wait`, `Repair burst`).
  - Blocked cards name the engine reason, not a code; `Confirm` stays disabled until all three pass.
- **Amount and zones:** depth slider paired with a number input (already present) and a compact zone table `Zone | acres | factor | mm | litres`, with the capped total and a `Zones capped` note naming the reduced rows.
- **Preview block:** mm, litres, hours, kWh, ¢, field water after, per-zone applied and the binding limit, all labelled `estimate`; the note says the engine settles the pass.
- **Budget strip:** `Limit 25 ML | Used 12.4 ML | Last pass day 148` with a lock glyph and a tooltip `Read-only - renew or switch the right from Water & Energy`.
- **Receipt:** settled litres, kWh, ¢, per-zone applied, field water after, and `View in journal`.
- **Failed-pass card** pinned under the field card until dismissed: exact blocker, `No water applied · No energy charged · No right consumed`, and the recovery button(s) from the enabling tool.
- **Primary flow:** select field -> read the three chips -> open Irrigate -> one card is red -> fix from the card -> preview updates -> confirm -> receipt -> budget strip moves.

## Data and server needs

- Render `waterService` and `waterBudget` from the existing field observation (`observe.ts:911-940, 1166-1186`); no new engine work for the check cards.
- Publish `soilWaterMm` with `fieldCapacityMm` and `wiltingPointMm` together so the field card can show a band, not a bare number (`observe.ts:990, 1193-1195`).
- Add pivot condition, clog state and last inspection to the machine projection consumed by the wizard (the tool already returns them, `field-work.ts:501-562`).
- Project per-zone rows (`zoneId`, acres, factor, mm, litres) from the same engine function `setVariableIrrigation` settles, and return them in the dry-run preview.
- Extend the typed preview with `fieldWaterAfter`, `perZone`, `bindingLimit` and `hours`; keep the refusal data (`remainingMm`, `capacityMm`, `suggestedMm`, `remedies`) from `water-rights.ts:734-777`.
- Map every rejection code to its enabling tool in the UI (`observe-alerts.ts:3116-3128` already does this server-side).
- Persist the failed pass client-side (last turn result) or as a session `failures` list so the card survives navigation.

## Accessibility

- The three checks are an ordered list with `aria-live="polite"` updates; each announces `Machine: blocked, pivot is clogged` as text, never colour alone.
- Fix buttons are inside the card they fix, so the keyboard path is linear: card -> fix -> amount -> confirm.
- The depth slider keeps its labelled number input (`irrigation-pass-wizard.tsx:429-454`); arrow keys step 1 mm and the value is echoed in `mm`.
- The zone table is a real table with `caption`, column headers and right-aligned tabular figures; the capped total sits in a `tfoot`.
- Units on every number: mm, L, ML, kWh, ¢, h. The estimate chip and the settled chip are text, not just colour.
- Reduced motion: no sprinkler or water-bar animation; the receipt appears at once with the final values.
- Glossary entries for `uniformity`, `wilting point`, `zone factor` and `binding limit` are missing from `glossary.ts` and should be added or linked.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can be watered by machine and that water is limited by a right.
- **Likely misconception:** a green field check means the pass will succeed. All three checks must pass, and the dialog shows which one is red.
- **First success:** complete a guided pass with a healthy pivot, a fresh right and a moist field, then read the receipt with litres, kWh and ¢.
- **Teaching order:** the three check cards, the depth control, zone factors, the read-only budget strip, then a failed pass and its recovery.
- **Safe practice:** the first pass is small on a moist field, so the right cannot be overdrawn and no energy is wasted.

## Usability risks

- **Trying to edit the budget strip** - prevention: lock glyph, muted text and no input affordance; recovery: the tooltip points to the rights section that can change it.
- **Confirming with a silently capped zone total** - prevention: the preview names the capped total and the reduced zones; recovery: adjust factors before confirming.
- **Retrying a failed pass without fixing the blocker** - prevention: the card names the exact blocker and Confirm stays disabled; recovery: one button per blocker (`Service pivot`, `Renew right`, `Wait`, `Repair burst`).
- **Trusting the season gauge** - prevention: label it `reported season water` and show its source; recovery: the right table beside it is the authoritative per-right figure.

## Emotional experience and pacing

- **Before:** quiet competence when the three checks are green; a small sting when one turns red.
- **During:** focus on depth and zones, with the estimate responding live.
- **After:** satisfaction at a settled receipt with no waste, and clarity when a pass is refused.
- **Peak and ending:** confirming with all three lights green is the peak; the receipt is the ending. Remove the feeling of losing water to a broken pivot.

## Juice and feedback moments

- **Three checks turn green** (level 1): each card settles with its value in sequence; reduced motion: all cards update at once; sound: none.
- **Pass receipt** (Guided Farm level 2, Manual 1, AI cockpit 0-1): litres, kWh and ¢ count to their settled values while the field water bar rises, skippable; reduced motion: final values with a highlight; sound: sprinkler patter, opt-in.
- **Failed pass** (level 1): the red card expands with the reason and the next action; reduced motion: same; sound: none.

## Open questions

- Is the three-card stack read top-to-bottom as a checklist, or do students treat the red card as the only thing that matters?
- Should zone factors be visible on the first pass, or withheld until the first multi-zone field?
- Is a lost stand after dispatch understandable as rare and documented, or does it feel unfair even with the replant offer?

## Acceptance criteria

- [ ] A student can complete a pass from the field card without reading JSON or a tool name.
- [ ] The three checks (machine, right, field) are visible in one dialog and name their blocker.
- [ ] A broken pivot, a saturated field and a below-wilting field are refused with a next action.
- [ ] The budget strip is clearly read-only.
- [ ] Per-zone factors appear in the preview and the receipt and are applied once.
- [ ] A failed pass leaves a persistent card with the recovery action.
- [ ] The pass appears in the journal/inbox and can be inspected.
- [ ] A refused pass changes nothing.

## Core dependencies (out of scope)

- Feasibility gate order and rejection codes are engine rules (`water-rights.ts:643-779`).
- Pivot uniformity, zone factor caps and settlement math are engine calibration.
- Soil-water response and crop yield effects are engine models.
- The budget view's data is engine state; the UI only presents it read-only.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - **The three checks are not the engine's checks.** `waterService` already carries `status`, `nextRejectionCode`, `nextRejectionReason`, `pivotClogged`, `pivotUniformityPct`, curtailment and `enablingTool` (`observe-alerts.ts:3391-3429`), but the wizard re-derives a weaker version from action availability and two ML sums. - still open
  - **The field check is blind to the soil.** Saturation, wilting and a burst pipe are the three refusals the prompt names, and none appears in `irrigation-pass-wizard.tsx:185-186` even though the engine refuses them (`water-rights.ts:689-721`). - still open
  - **No per-zone story.** The slider applies one depth to the whole field (`irrigation-pass-wizard.tsx:429-454`); zone factors are a per-field table on the desk (`water-desk.tsx:1015-1080`) and variable-rate irrigation is only a raw `rates` array in Manual. - still open
  - **The budget strip can overstate the season total.** `capacityStatus` recursively sums every key matching `ml` across all records (`water-plan.ts:180-233`), so a right limit and a source limit can both land in one "Season water used" gauge; it is also not marked read-only. - still open
  - **The receipt is generic.** The preview is an estimate, but after dispatch the dialog keeps the same preview block; there is no settled receipt with the per-zone applied and the field water after (`action-dialog.tsx:249-382`). - still open
  - **Failures evaporate.** A refused pass leaves an outcome banner that disappears with the dialog; nothing pins the blocker to the field. - still open
  - **Pivot service and right renewal are not verbs in the pass.** They exist as separate tools (`water-operations.ts:215-255`; `buy_water_right` in the schema fallbacks) but the check cards have no buttons. - still open
  - **No field-card water summary.** The field card shows crop, stage and acres only (`selected-entity.tsx:13-42`); there is no pivot chip, soil-water band or right chip. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
