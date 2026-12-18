# Field verification inspector - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-20-field-verification-inspector.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported: the Contractors desk projects verification outcomes (pass/issue/pending, source, rework hours, day), lists the check kinds as plain words, prefills only declared ids, and honestly names the tools that own unpublished data - but the gate readings, PASS/ISSUE receipt, rework tracker, $50 credit card and ecosystem-credit panel are still absent, and the panel's two tool buttons are disabled in the only desk that renders it. No previously reported gap is fixed this run: the panel still lives in Contractors rather than on the work-order card (`src/_astro/src/components/game/contractor-desk.tsx:661-666`), the Contractors tab still filters by `/contractor|custom|hire|booking|service|quote|capacity/` (`src/_astro/src/components/game/office-dialog.tsx:181-184,700-701`), so both buttons stay disabled with a phase-blame tooltip (`contractor-desk.tsx:288-315`), and no gate preview, receipt, tracker or credit card exists in `_astro`.

## What the prompt asks for

- Verify finished work across eight check kinds and return a clear pass or issue report with rework hours.
- Make the gates honest: low condition, low dig skill or wet grain produce an issue, not a silent pass.
- Reward genuine quality: the $50 clean-audit credit pays only when every gate is clean.
- Tie ecosystem credits to operations-log evidence, refusing a claim with nothing attached.
- Keep the result inspectable and the rework trackable until a later clean record closes it.
- Guided Farm: a "Verify work" verb on the work-order card, a checklist, a result report with an issue list and rework plan, a rework tracker, a clean-audit credit card and an ecosystem-credit claim panel.
- Manual: verify-field and verify-ecosystem tools, eight check-kind selectors, work-order effect detail, bin moisture, spray card, feed audit and a ledger credit line.
- AI cockpit: a trace showing the chosen check, the gate readings, the evidence filed and the pass/issue plus rework decision.
- Before commitment: what will be compared, each gate against its threshold, what failing costs, and whether the credit is still reachable.
- After commitment: an in-dialog receipt with the per-check table, measured vs expected in plain units, rework hours and credit status - not a toast.
- PASS/ISSUE is words plus icons; gate chips carry values, units and a status word; no raw tool name, check-kind id or JSON reaches the player; 360 px and axe-clean.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = reachable through a generic desk, list or raw value but not taught, gated or reconciled; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Verification outcome history | partial | partial | no | `verificationRows` filters `context.records` and labels PASS / ISSUE_FOUND / pending (`verification-panel.ts:127-152`); rendered as a flat list (`contractor-desk.tsx:243-270`). |
| Eight check kinds as named rows | partial | partial | no | Chips come from the `verify_field` select options and are title-cased (`verification-panel.ts:155-175`, `contractor-desk.tsx:271-287`); no icon, purpose line or gate chip. |
| Gate readiness before running | no | no | no | Not in `TurnContext`; the panel says gates are only checked at run time (`verification-panel.ts:226-236`); engine constants `verification.ts:91-95,118`. |
| PASS / ISSUE receipt with rework hours | partial | partial | no | Aggregate badges plus per-row rework hours and day (`contractor-desk.tsx:238-266`); no verdict card, per-check table or measured vs expected. |
| Rework tracker and re-verify | no | no | no | `reworkComplete` only changes a label (`verification-panel.ts:103-110`); supersession is engine state (`verification.ts:772-808,879`); no tracker or button. |
| $50 clean-audit credit card | no | no | no | Credit exists (`verification.ts:686,912`); the panel only points at the tool (`verification-panel.ts:229-231`); no card, no blocking gate. |
| Ecosystem-credit claim with evidence | no | no | no | `verify_ecosystem_credits` takes recordId, fieldId, loggedActions, practice (`advanced-systems.ts:2198-2214`); nothing in `_astro` calls it. |
| Repeat check does not stack credit | no | no | no | Credit settles once per year (`verification.ts:792-808`); no pre-submit or post-run message exists anywhere. |
| Work-order entry and prefill | partial | partial | no | Prefill only declared id keys (`verification-panel.ts:177-204`); the panel lives in Contractors (`contractor-desk.tsx:661-666`), while Work Orders offers a generic button without prefill (`work-orders-desk.tsx:254-261,480-492`). |
| Buttons usable where the panel renders | no | no | no | The Contractors tab filters actions by its own regex (`office-dialog.tsx:181-184,700-701`), so both buttons render disabled (`contractor-desk.tsx:288-315`). |
| Journal / inbox linkage | no | no | no | No verification entry in the journal; the inbox alert says "call get_verification_status" (`src/farmbench/engine/observe-alerts.ts:3020-3036`). |
| AI decision line on pass/issue | no | no | partial | The trace humanizes tool names and shows errors (`decision-trace-panel.tsx:42-56`); no gate readings, credit state or rework decision. |

## Gaps

- The panel is in the Contractors desk, not on the work-order card it verifies (`contractor-desk.tsx:661-666`); Work Orders has no verification verb of its own, at best one of six generic action buttons (`work-orders-desk.tsx:254-261,480-492`).
- Both panel buttons are dead on arrival: the Contractors tab passes only actions matching `/contractor|custom|hire|booking|service|quote|capacity/` (`office-dialog.tsx:181-184,700-701`), and neither verify tool matches, so `view.verifyAction` and `view.statusAction` are undefined (`contractor-desk.tsx:288-315`).
- The disabled tooltips blame the phase - "verify_field is not available in this phase" (`contractor-desk.tsx:293-297,306-310`) - when the real cause is the desk filter; that is a false explanation on a player surface.
- No readiness preview: condition, skill and moisture gates are enforced engine-side (`verification.ts:293-461`) and the panel only says they are checked at run time (`verification-panel.ts:226-236`), so the "too wet to check" lesson cannot happen before spending effort.
- No result receipt: the list is cumulative history, not the outcome of the check just run; there is no PASS/ISSUE headline, per-check table, affected area or priced effect, although the engine computes reasons and rework hours (`verification.ts:259-586,629`).
- No rework tracker: open issues, hours remaining and `reworkComplete` supersession exist only in engine state (`verification.ts:772-808,879`), so an issue seems to vanish or never clear.
- No clean-audit credit card: `auditReady`, the $50 and the unmet prerequisites are never shown (`verification.ts:686,841-912`; `records.ts:91-103`).
- No ecosystem-credit panel: the required record, field, logged actions and practice (`advanced-systems.ts:2198-2214`) have no picker, attach step or refusal copy.
- No repeat-check state: "already verified today; no additional credit" does not exist in the codebase; only the yearly settlement guard does (`verification.ts:792-808`).
- The outcome list is only as good as the generic record projection: `idOf` returns `workOrderId`, so outcomes for one work order collapse to a single record (`records.ts:136-155,257-277`), and the walk stops at `MAX_RECORDS = 800` (`records.ts:15`) with no truncation notice - the panel can silently under-report.
- Check-kind chips expose the raw engine id in a hover title (`contractor-desk.tsx:279`), which the prompt forbids on a player surface.
- No `language.ts` entries for verification, rework, missing records or unmet prerequisites, and no Guided suggestion or tutorial objective (`suggestions.ts` has none).
- `AIScreen`/`RunDetail` show a generic trace (`decision-trace-panel.tsx:42-56`); no gate readings, evidence filing or rework decision line.
- (new) Every outcome row is headed by the raw work-order id in mono (`contractor-desk.tsx:251-254`) instead of a field or crop name, so the list reads like a log file even before the collapsed-record problem hides rows.

## Proposed UX

- **Work-order card verb:** a completed order shows `Unverified` with a quality hint and one `Verify work` button; verification leaves Contractors and lives with the work it inspects.
- **Verification checklist (dialog):** eight radio rows - Dig, Coverage, Loss, Stand count, Spray card, Feed audit, Bin probe, Calibration - each with an icon, a one-line purpose and gate chips (`Condition 62 / 50`, `Dig skill 1.2 / 0.5`, `Bin moisture 13% / 15% max`), plus a `ready` or `needs attention` word.
- **Check sheet:** the work order, field or bin, the measured values, and a plain-language "what we will compare" line (combine bounds, sprayer bounds, planter depth, skill), with the deal stated before the confirm: what failing costs (issue + rework hours) and whether the $50 is still reachable.
- **Result receipt:** a large `PASS` or `ISSUE FOUND` with icon and text, the per-check table (measured vs expected in plain units), total rework hours, the affected area and `Plan rework` / `Done`.
- **Rework tracker:** open issues grouped by field, hours remaining, the blocking reason, and a `Re-verify` button that only clears the issue after a later clean record.
- **Clean-audit credit card:** every gate as a checklist row, a greyed `$50` with the blocking gate named beneath it, and a ledger line when it posts.
- **Ecosystem-credit panel:** claim type, the record and practice, an operations-log evidence picker by date and description (entry id only in a hover title), an attach click, and the refusal "Attach the operations log for this work first."
- **Repeat state:** "This work is already verified for today; no additional credit" shown before the run, not discovered after.
- **Primary flow:** finish a job -> `Unverified` -> open the checklist -> read gates -> pick a check -> read the deal -> run -> read the receipt -> plan rework -> re-verify -> credit posts -> claim ecosystem credits or move on.
- Keep the existing honest not-published list (`verification-panel.ts:226-236`) until each item above is projected; delete a line only when its panel exists.

## Data and server needs

- Project `verificationFieldsFor` (`verification.ts:841-912`) into `TurnContext`: checks, issues, missing records, rework hours, last outcome, operations-log coverage, chain duties complete/total, `auditReady`, the credit cents and `unmetPrerequisites` (`records.ts:88-113`).
- Replace the generic outcome records with a dedicated projection carrying one record per `(work order, check kind, day)`; the generic walk keys them by `workOrderId` and dedupes (`records.ts:136-155,257-277`) under an 800-record cap (`records.ts:15`).
- Publish pre-run gate readings (machine condition, crew dig skill, bin moisture) with their thresholds from the same inputs the check consumes (`verification.ts:91-118,293-461`).
- Publish outcome detail (reasons, measured vs expected, affected area, priced effects) from `evaluateVerificationCheck` (`verification.ts:259-586`) so the receipt can explain the cost.
- Publish the open-issue set with hours remaining and the later-record supersession that clears it (`verification.ts:772-808,879`).
- Map `unmetPrerequisites` codes to player copy (`no_verification`, `outstanding_issues`, `missing_records`, `operations_log_coverage`, `chain_duties`) at their source (`records.ts:91-103`).
- Curate `verify_field` (`scheduler.ts:620`), `get_verification_status` (`records.ts:82`) and `verify_ecosystem_credits` (`advanced-systems.ts:2198`) as actions in the Work Orders (and ecosystem) desks with prefilled work-order ids, or widen the Contractors filter if the panel stays (`office-dialog.tsx:181-184`).
- Expose the ecosystem claim requirements and evidence state from the registry (`advanced-systems.ts:2198-2214`) instead of hard-coding them.
- Add `language.ts` entries for issue, rework, missing record, unmet prerequisite and repeat check, and a Guided suggestion for the first verification.

## Accessibility

- PASS/ISSUE uses words plus icons, never colour alone; the current badges (`contractor-desk.tsx:238-242`) are words but carry no verdict meaning.
- Gate chips are text with units and a status word (`Condition 38 / 50 - not ready`), not a tinted bar.
- Money in dollars, moisture in percent, depth in centimetres or inches as configured; rework hours always suffixed `h` (the row does this at `contractor-desk.tsx:260-265`).
- The receipt is announced in a live region; the per-check table has row headers and a caption.
- Reduced motion removes the clipboard stamp animation; the verdict text remains.
- The eight check kinds are plain words in the accessible name, and the raw value stays out of the title attribute (`contractor-desk.tsx:279`).
- Keyboard path: focus starts on the check-kind radio list, Tab reaches the confirm button, Escape closes and returns focus to the work-order card.
- At 360 px the gate chips, per-check table and rework rows wrap in one column with no horizontal overflow; `Run check` and rework buttons are 44 px targets.
- Axe reports no serious or critical violations with the receipt open; disabled controls must explain themselves in visible text, not only a title (`contractor-desk.tsx:293-297`).

## Player mental model and learnability

- **Prerequisites:** the student has completed a field operation and can read a work-order card.
- **Likely misconception:** "verified means the work was good." A check can return ISSUE FOUND with rework hours; only an all-clean record earns the $50.
- **First success:** run one check, fix one issue, re-verify, and see the clean-audit credit post.
- **Teaching order:** what each of the eight check kinds looks at, the gate chips, running a check, the receipt, then rework and re-verify.
- **Safe practice:** the checklist shows gates before running, so a wet field or damp bin can be predicted without spending effort.

## Usability risks

- **Running a check that will fail the gate** - prevention: gate chips show condition, skill and moisture against their minimums; recovery: "Field condition is 38 (minimum 50). Wait for it to dry or choose another field."
- **Expecting an issue to clear on its own** - prevention: the tracker keeps the issue open with hours remaining; recovery: it closes only after a later record with rework complete (`verification.ts:879`).
- **Claiming ecosystem credits without evidence** - prevention: the panel lists the required record, field, logged actions and practice and greys the claim until attached; recovery: "Attach the operations log for this work first."
- **Stacking credits by repeating checks** - prevention: a repeat check says no additional credit before the run; recovery: the yearly settlement guard posts nothing (`verification.ts:792-808`).
- **Trust risk - a PASS row read as the credit** - prevention: the credit card lists every gate separately from the row verdicts, and only the ledger line is settled payment.
- **Trust risk - a silently incomplete history** - prevention: the list states when outcome records were collapsed or truncated; recovery: `get_verification_status` is one click away with the full totals. Today neither the collapse nor the 800-record cap is surfaced (`records.ts:15,136-155,257-277`).
- **A missing measurement read as passing** - prevention: a gate with no reading says "not measured" and blocks the credit; recovery: the check sheet names the missing input.

## Emotional experience and pacing

- **Before:** pride with a hint of doubt after finishing a big job.
- **During:** methodical inspection - the clipboard walk where one missed row matters.
- **After:** earned satisfaction when the $50 posts; responsibility when an issue appears with a rework plan.
- **Peak and ending:** the PASS or ISSUE FOUND verdict is the peak; the posted clean-audit credit is the ending. Remove the feeling that verification is a rubber stamp - today a flat row list (`contractor-desk.tsx:243-270`) gives no peak at all.

## Juice and feedback moments

- **Check result** (level 2): the verdict stamp lands as PASS or ISSUE FOUND with the per-check table; reduced motion: final stamp; sound: clipboard tap, opt-in.
- **Issue found** (level 2): the affected area highlights on the field or bin view beside the rework hours; reduced motion: static highlight; sound: none.
- **Rework complete** (level 2): the issue row clears after a clean re-check; reduced motion: instant clear; sound: none.
- **Clean-audit credit** (level 3, milestone): the greyed `$50` fills and posts with a ledger line; reduced motion: final value; sound: cash register, opt-in.

## Open questions

- Are eight check kinds too many before the first success, and should the first session offer only two?
- Do students understand the difference between the condition, skill and moisture gates?
- Should ecosystem-credit evidence be attachable from the operations log in one click?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can verify a finished job and understand each of the eight check kinds.
- [ ] Readiness gates are shown before running, and failing them produces a specific message.
- [ ] An issue shows rework hours and clears only after a later clean record.
- [ ] The $50 credit is unavailable until every gate is clean, with the blocking gate named.
- [ ] Ecosystem credits are refused without operations-log evidence.
- [ ] The result and any credit appear in the journal and can be inspected later.
- [ ] Repeated checks do not stack credits and the repeat is announced.
- [ ] No check changes crop or livestock state directly.
- [ ] No raw tool name, check-kind id or JSON appears on the checklist or in a chip title; check kinds read as plain names.
- [ ] A check ends in an in-dialog receipt with the per-check table and rework hours, not a toast.
- [ ] The verification panel's buttons are enabled in the desk that renders them, and a disabled control states the real reason in visible text.
- [ ] A 360 px render of the receipt has no horizontal overflow, and axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Machine bounds, calibration math, moisture measurement and skill effects are engine-owned (`verification.ts:259-586`); the UX only presents their comparisons.
- Whether an audit should consume crew capacity is a scheduler question; the UI reflects the configured behaviour.
- Full precision-agronomy analytics are separate systems; this surface buys a verification outcome, not an agronomy model.
