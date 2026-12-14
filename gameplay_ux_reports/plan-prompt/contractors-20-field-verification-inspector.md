# Field verification inspector - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-20-field-verification-inspector.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine runs eight behind-the-machine check kinds, prices rework, tracks issues and gates a $50 clean-audit credit, and Manual can invoke `verify_field`, `verify_ecosystem_credits` and `get_verification_status`, but Guided Farm has no work-order verify entry, checklist, result card, rework tracker or credit card, and the ecosystem evidence panel does not exist.

## What the prompt asks for

- Verify finished work across eight check kinds (dig, coverage, loss, stand count, spray card, feed audit, bin probe, calibration) and get a clear pass or issue report with rework hours.
- Make the gates honest: low field condition, low dig skill, wet bin or missing evidence produce an issue, not a silent pass.
- Reward genuine quality: the $50 clean-audit credit pays only when every gate is clean.
- Tie ecosystem credits to real operations-log evidence, refusing a claim without records.
- Keep the result inspectable and the rework trackable until a later clean record closes it.
- Surfaces: work-order card -> "Verify work", verification checklist, result report with issue list and rework plan, rework tracker, clean-audit credit card, ecosystem-credit claim panel.
- Manual: verify field and verify ecosystem credit tools, eight check-kind selectors, work-order effect detail, bin moisture, spray card, feed audit, ledger credit line.
- AI cockpit: a trace of choosing a check kind, reading the gates, filing ecosystem evidence and reacting to an issue, with a decision line recording pass/issue and the rework decision.
- Failure states: low condition, low dig skill, wet bin, missing evidence, open issue, repeat check.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice a completed work order as "Unverified" | no | partial | no | Work orders are in `TurnContext` (`protocol.ts:1201`) but only the Equipment desk reads them (`equipment-desk.tsx:1052,1149`); no field work-order card |
| Choose among the eight check kinds | no | partial | no | `verify_field` schema `scheduler.ts:603-660`; whitelist `work-orders.ts:360-384`; generic form `action-dialog.tsx:84-198` |
| Read readiness gates before running | no | partial | no | Condition, operator, skill, calibration and evidence are evaluated inside the handler (`scheduler.ts:700-780`); the form shows only schema hints |
| Run a check and read PASS / ISSUE FOUND with rework hours | partial | partial | no | Generic result banner `action-dialog.tsx:358-380`; outcome data `scheduler.ts:880-1000` |
| Issue location, cause and suggested rework | no | partial | no | Downstream codes `VERIFY_ISSUE`, `VERIFY_RESEED`, `SPRAY_DRIFT_RECORD`, `MISSING_RECORD_REFILE` (`scheduler.ts:950-1000`); no result card |
| Rework tracker that clears on a later clean record | no | no | no | `verificationOutcomeFor` duplicate guard `scheduler.ts:710-730`; no tracker surface |
| Clean-audit credit card ($50, greyed until clean) | no | partial | no | `CLEAN_AUDIT_CREDIT_CENTS` `verification.ts:691`; gate `verification.ts:915-917`; status tool `records.ts:85-135`; no card |
| Ecosystem-credit claim with operations-log evidence | no | partial | no | `verify_ecosystem_credits` `advanced-systems.ts:2052-2130`; no claim panel |
| Repeat check does not stack credit | partial | partial | no | Duplicate result `scheduler.ts:710-730`; only visible in tool data |
| Result and credit in the journal and inspectable | partial | partial | no | Journal inbox text `journal-panel.tsx:290-347`; no verification entry type |
| AI decision line: pass/issue and rework decision | no | no | partial | `AIScreen.tsx:754-835` shows raw log/timeline text only |

## Gaps

- No verification entry point in the Guided Farm: the field card and work-order surfaces never offer "Verify work", and the action catalogue has no verify chore (`action-catalog.ts:40-946` covers plant, spray, harvest, certification, residue and others, but not verification).
- The eight check kinds and their gates are hidden inside the tool schema and handler; the checklist, gate chips and "what we will compare" lines from the prompt have no UI.
- No result card exists. The only feedback is the generic outcome banner and, later, inbox text with the tool message; rework hours and downstream codes are not presented as a plan.
- No rework tracker: the engine keeps the issue open until a later clean record (`scheduler.ts:710-730`, `verification.ts`), but the player cannot see open issues grouped by field or a re-verify button.
- The $50 clean-audit credit is invisible until it posts; `get_verification_status` already reports `cleanAuditCreditCents` and `unmetPrerequisites` (`records.ts:85-135`), but no card renders them.
- No ecosystem-credit claim panel with required evidence and a refusal message; the tool is a specialist form.
- `hints.ts:3-32`, `suggestions.ts:120-341` and `glossary.ts` have no verification, rework or clean-audit entries.
- Work orders live only in the Equipment desk, so a verification task is not connected to the field or bin it inspects.

## Proposed UX

- **Work-order card** (Fields desk, on the field detail and in the Equipment desk queue): "Plant 40 ac - complete, unverified" with a quality hint and a "Verify work" button; the card states that verification reads finished work and changes no crop or livestock state.
- **Verification checklist sheet** (opens from the card): eight rows, each with an icon, a one-line purpose ("Stand count: did the planter hit the target population?"), gate chips ("Condition 62 / 50", "Dig skill 0.6 / 0.5", "Bin moisture 13% / 15%") and a ready / needs-attention state. Rows the gates would fail are marked before running.
- **Check sheet**: the work order, field or bin, measured values, and a plain line "We will compare: combine losses vs 1.5%, fan speed vs setting, planter depth vs 4 cm". The run button says what failing costs ("An issue adds 2 rework hours").
- **Result card**: a large PASS or ISSUE FOUND, the per-check table with measured vs expected in plain units, total rework hours and the affected area. Buttons "Plan rework" and "Done".
- **Rework tracker** (Fields desk panel): open issues grouped by field, hours remaining, the cause, and a Re-verify button that is only enabled when a later record for the same work exists.
- **Clean-audit credit card**: a checklist of all gates (checks, issues, missing records, operations-log coverage, chain duties) with a greyed "$50" until each is clean; the blocking gate is named.
- **Ecosystem-credit panel**: claim type, required operations-log evidence, an attach button, and the refusal "Attach the operations log for this work first."
- Primary flow: field/work order -> Verify work -> checklist -> check sheet -> result -> rework -> re-verify -> credit.
- Progressive disclosure: the checklist is one sheet; the per-check table and downstream effects stay collapsed behind the result card.

## Data and server needs

- Project `get_verification_status` (`records.ts:85-135`) into the Guided Farm context or call it on demand for the credit card: `checks`, `issues`, `missingRecords`, `operationsLogCoveragePct`, `chainDuties`, `cleanAuditCreditCents`, `unmetPrerequisites`.
- Expose work-order `effectData` and existing verification outcomes as a typed view so the work-order card can say "unverified" and the rework tracker can group by field; `verificationOutcomeFor` already resolves a prior order's record (`scheduler.ts:710-730`).
- Add a read-only readiness preview before running: the gates (machine condition, operator skill, bin moisture, calibration) are currently evaluated in the handler (`scheduler.ts:700-780`); a `whatWouldFail` block would let the checklist be honest without duplicating engine math.
- Surface the operations-log evidence list (entries by field and action, `operations-log.ts:19-54`) in the ecosystem claim panel, and return the refusal reasons from `verify_ecosystem_credits` (`advanced-systems.ts:2052-2130`).
- The credit posts through the ledger at `verification.ts:796-807`; emit a typed inbox entry with the cents and the gate that unblocked it.
- Alerts already say that issues and missing records block the credit (`observe-alerts.ts:2812`); link the alert to the credit card.

## Accessibility

- PASS and ISSUE use words plus icons, never colour alone.
- Gate chips are text ("Condition 38 / 50") with a status word; units are percent, centimetres or inches as configured.
- Results are announced in a live region; the issue table has row headers and a caption.
- Reduced motion removes clipboard-check animations; the result text remains.
- The eight check kinds are described in plain language first and internal names second; keyboard path is card -> checklist -> row -> run.

## Player mental model and learnability

- **Prerequisites:** the student has completed a field operation and can read a work-order card.
- **Likely misconception:** "verified means the work was good." Verification can find an issue with rework hours; only a clean record earns the $50 credit, and the result card must show both ideas.
- **First success:** run one check, fix one issue, re-verify and earn the clean-audit credit.
- **Teaching order:** what each of the eight kinds inspects -> the gate chips -> running a check -> rework and re-verify.
- **Safe practice:** the checklist shows gates before running, so a student can see that a wet field or damp bin will fail before spending effort.

## Usability risks

- **Running a check on a field that will fail a gate** - prevention: gate chips show condition, skill and moisture against their minimums; recovery: "Field condition is 38 (minimum 50). Wait for it to dry or choose another field."
- **Expecting an issue to clear on its own** - prevention: the rework tracker keeps the issue open with hours remaining; recovery: it closes only when a later record for the same work shows rework complete.
- **Claiming ecosystem credits without evidence** - prevention: the panel lists required operations-log evidence and greys the claim until attached; recovery: "Attach the operations log for this work first."
- **Stacking credits by repeating checks** - prevention: a repeat check says "already verified for today; no additional credit"; recovery: no second credit posts.

## Emotional experience and pacing

- **Before:** pride with a hint of doubt after finishing a big job.
- **During:** methodical inspection - the clipboard walk where one missed row matters.
- **After:** earned satisfaction when the $50 posts; responsibility when an issue appears with a rework plan.
- **Peak and ending:** the PASS or ISSUE FOUND verdict is the peak; the posted clean-audit credit is the ending. Remove the feeling that verification is a rubber stamp.

## Juice and feedback moments

- **Check result** (level 2): the verdict stamp lands as PASS or ISSUE FOUND with the per-check table; reduced motion: final stamp; sound: clipboard tap, opt-in.
- **Issue found** (level 2): the affected area highlights on the field or bin view with rework hours; reduced motion: static highlight; sound: none.
- **Rework complete** (level 2): the issue row clears after a clean re-check; reduced motion: instant clear; sound: none.
- **Clean-audit credit** (level 3): the greyed "$50" fills and posts with a ledger line; reduced motion: final value; sound: cash register, opt-in.

## Open questions

- Are eight check kinds too many before the first success, and should the first session offer only two?
- Do students understand the difference between condition, skill and moisture gates?
- Should ecosystem-credit evidence be attachable from the operations log in one click?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can verify a finished job and understand each of the eight check kinds.
- [ ] Readiness gates are shown before running, and failing them produces a specific message.
- [ ] An issue shows rework hours and clears only after a later clean record.
- [ ] The $50 credit is unavailable until every gate is clean.
- [ ] Ecosystem credits are refused without operations-log evidence.
- [ ] Repeated checks do not stack credits.
- [ ] No check changes crop or livestock state directly.

## Core dependencies (out of scope)

- Machine bounds, calibration math, moisture measurement and skill effects are engine-owned; the UX only presents their comparisons.
- Whether an audit should consume crew capacity is a scheduler question; the UI reflects the configured behaviour.
- Full precision-agronomy analytics are separate systems; this surface buys a verification outcome, not an agronomy model.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - No verification entry point in the Guided Farm: the field card and work-order surfaces never offer "Verify work", and the action catalogue has no verify chore (`action-catalog.ts:40-946` covers plant, spray, harvest, certification, residue and others, but not verification). - still open
  - The eight check kinds and their gates are hidden inside the tool schema and handler; the checklist, gate chips and "what we will compare" lines from the prompt have no UI. - still open
  - No result card exists. The only feedback is the generic outcome banner and, later, inbox text with the tool message; rework hours and downstream codes are not presented as a plan. - still open
  - No rework tracker: the engine keeps the issue open until a later clean record (`scheduler.ts:710-730`, `verification.ts`), but the player cannot see open issues grouped by field or a re-verify button. - still open
  - The $50 clean-audit credit is invisible until it posts; `get_verification_status` already reports `cleanAuditCreditCents` and `unmetPrerequisites` (`records.ts:85-135`), but no card renders them. - still open
  - No ecosystem-credit claim panel with required evidence and a refusal message; the tool is a specialist form. - still open
  - `hints.ts:3-32`, `suggestions.ts:120-341` and `glossary.ts` have no verification, rework or clean-audit entries. - still open
  - Work orders live only in the Equipment desk, so a verification task is not connected to the field or bin it inspects. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
