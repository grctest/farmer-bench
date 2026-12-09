# Field verification inspector - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-20-field-verification-inspector.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `verify_field` and `verify_ecosystem_credits` exist and work orders are visible in Manual, but there is no verification checklist, readiness gates, result card, rework tracker or clean-audit credit card, so the eight check kinds are just eight more form names.

## What the prompt asks for

- Verify finished work across eight check kinds and get a clear pass or issue report with rework hours.
- Make the gates honest: too wet, too rough, low skill or wet grain produce an issue, not a silent pass.
- Reward genuine quality: the $50 clean-audit credit pays only when every gate is clean.
- Tie ecosystem credits to real operations-log evidence, so a claim without records is refused.
- Keep the result inspectable and the rework trackable.
- Provide a checklist, check sheet, result card, rework tracker, credit card and ecosystem-credit panel.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See completed work orders and quality hints | no | partial | no | `EntityList` "Work orders" card in `PlayScreen.tsx`; Guided has no work-order card |
| Choose among eight check kinds | no | partial | partial | `verify_field` is a generic tool with a check-kind field; no checklist |
| Readiness gates (condition, skill, moisture) | no | no | no | Gates exist in the engine; no projection in `TurnContext` |
| Run check and read PASS / ISSUE | partial | partial | partial | Result appears in last-turn/inbox as code and text |
| Rework hours and affected area | no | no | no | Returned in tool data but not modelled as a UI object |
| Track open issues and re-verify | no | no | no | No issue list or re-verify path |
| $50 clean-audit credit | no | no | no | No credit card or gate checklist |
| Ecosystem credit with evidence | no | partial | no | `verify_ecosystem_credits` generic form; evidence attach is a free-text field |

## Gaps

- `Guided Farm`: no work-order card, no `Verify work` verb and no link from a completed chore to verification.
- `PlayScreen.tsx`: work orders are a plain list of `key: value` summaries; no per-order detail or verification entry point.
- No checklist with eight rows, gate chips and ready/needs-attention states.
- No result card with a per-check table, measured vs expected values and rework hours.
- No rework tracker; an issue cannot be cleared by a later clean record in the UI.
- No clean-audit credit card showing which gate still blocks the $50.
- `AIScreen`: no pass/issue decision line; transcript lists tool names.

## Proposed UX

Add a **Work-order inspector** reachable from every completed work order.

- **Checklist:** eight rows (dig, coverage, loss, stand count, spray card, feed audit, bin probe, calibration) with an icon, one-line purpose, gate chips ("Condition 38 / 50", "Dig skill 0.4 / 0.5", "Bin moisture 18% / 15%") and a ready/needs-attention state.
- **Check sheet:** the work order, field or bin, measured values and a plain-language "what we will compare" line.
- **Result card:** a large PASS or ISSUE FOUND, a per-check table, rework hours and `Plan rework` / `Done`.
- **Rework tracker:** open issues by field, hours remaining and `Re-verify`; an issue clears only after a later clean record.
- **Clean-audit credit card:** a checklist of all gates and a greyed-out "$50" until every gate is clean.
- **Ecosystem-credit panel:** claim type, required operations-log evidence, attach control and a refusal message when nothing is attached.

Primary flow: finish a job -> unverified card -> checklist -> readiness -> run -> issue -> rework -> re-verify -> credit.

## Data and server needs

- Add a `verification` projection to `TurnContext`: per work order, check kinds, gate values and thresholds, issue state, rework hours, credit status and operations-log evidence availability.
- Expose measured-vs-expected values from the engine in typed form rather than free text.
- Add `VerificationCheckView`, `IssueView` and `AuditCreditView` to `protocol.ts`; persist results so re-verification can compare later records.
- Ensure work-order records and operations-log references appear in `records.ts` and entity options.
- Reuse `verify_field`, `verify_ecosystem_credits`, `start_work_order` and the crew assignment path.

## Accessibility

- PASS/ISSUE uses words plus icons, never colour alone.
- Gate chips are text ("Condition 38 / 50") with a status word.
- Money is dollars; moisture is percent; depth uses the configured units.
- Results are announced in a live region, and the issue table has row headers.
- Reduced motion removes clipboard-check animations; the result text remains.
- The eight check kinds are described in plain language, not by internal name only.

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
