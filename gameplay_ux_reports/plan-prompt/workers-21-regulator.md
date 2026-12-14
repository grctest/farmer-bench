# Regulator counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-21-regulator.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - regulator standing is projected and rendered as one generic counterparty row, and the Programs and Certification desks surface audit, spot-check and noncompliance hints with deadline text, but there is no compliance center, no violation card with a fine and an exact fix, no standing history, no rider premium, and the published filings and open-violation counts never reach the screen.

## What the prompt asks for

- Make compliance a clear calendar and checklist rather than a scare.
- Show standing and what it changes: prices, terms and insurance riders.
- Make violations specific: what happened, the severity, the fine and the fix.
- Teach that a breach has a lasting effect and a repair path.
- Keep the regulator a counterparty with no personal or home-life dimension.
- In Guided Farm: the Regulator card, the Compliance center, inspection notices, violation alerts and the standing panel; in Manual: compliance, filing and reputation tools; in the AI cockpit: a compliance job view with standing, filings, violations and their economic effects.
- Support viewing standing, filing a report, preparing for an inspection, responding to a violation, reviewing the liability rider and checking deadlines.
- Show the Regulator card (name, standing band, trusted-threshold progress, open items), the Compliance center (Filings, Inspections, Violations tabs with status, due date and action per row), the Violation card (kind, severity, date, fine, exact fix), the Inspection checklist (pass, gap or not applicable with a readiness percentage), the Standing panel (score history with causes and the price and rider effects) and the empty state "No compliance items. Keep an eye on the calendar."
- Before commitment show filing cost, standing effect, fine avoided and any price or term effect; warn about late filings and severe violations.
- After commitment: standing moves with a signed delta and a reason, the calendar clears, and the rider premium updates.
- Keep a violation on the card until resolved instead of showing it as a toast.
- Progress from the first simple filing, to the first inspection checklist, to the first violation response, then pollution liability, multiple permits and a trusted-standing bonus.
- Recover from a late filing, a violation, a failed inspection and a standing collapse, and never double-count the same violation.
- Delegate compliance work to a foreman or accountant but always show the result on the card; reminders are automatic, filings require confirmation; AI mode shows each decision, filing and standing delta.
- Accessibility: standing as number plus band plus threshold, severity words rather than red alone, a calendar list view and keyboard path, consistent money, reduced motion for the progress ring, and long regulator text summarized with the full text expandable.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Regulator card with standing, threshold and open items | partial | no | no | Only a generic counterparty row (`counterparty-panel.tsx:167-198`); standing is projected at `observation.ts:639-651` |
| Compliance center with Filings / Inspections / Violations | no | no | no | Programs desk groups generic program records (`programs-desk.tsx:449-476`) with no compliance tabs |
| File a report with cost and standing preview | partial | partial | no | `file_report` is a Manual tool (`compliance.ts:482`); the generic preview (`action-dialog.tsx:249-382`) shows only primitive details |
| Inspection checklist with readiness score | no | no | no | `programs-desk.tsx:208-264` shows spot-check fields; no checklist or readiness |
| Violation card with severity, fine and exact fix | partial | partial | no | Noncompliance appears only as a hint group (`certification-desk.tsx:30-37`); no card |
| Standing effect on prices, terms and rider premium | no | no | no | The pollution rider exists in the engine (`waste-system.ts:882-900`) and is never surfaced in the client |
| Compliance calendar with act-by dates | partial | partial | no | Deadline text lists (`office-dialog.tsx:629-655`, `journal-panel.tsx:364-388`, `programs-desk.tsx:639-674`) |
| Violation resolved once, no double count | partial | partial | no | The engine suppresses a second same-day hit (`reputation.ts:215-243`); no UI shows resolution |
| AI compliance view | no | no | partial | Log stream only (`AIScreen.tsx:806-820`); no compliance domain in `decision-trace.ts:3-100` |

## Gaps

- `src/_astro/src/game/counterparty-plan.ts:144-161` maps `regulatorStanding` into a row with only score and band; `counterparty-panel.tsx:190-197` renders only standing/band/reputation/blacklist lines, so the published `filings`, `openViolations` and `nextEnablingTool` from `reputation.ts:507-529` are dropped.
- `src/_astro/src/components/game/programs-desk.tsx:29-32` lumps programs, certifications, leases, audits and chains into one desk; no tab says which items are filings due, inspections scheduled or violations open, and `:530-535` counts applications and deadlines rather than compliance state.
- `src/_astro/src/components/game/programs-desk.tsx:106-365` renders financials, timeline, spot check, audit and NAV delta for a selected record, but there is no violation severity, fine, exact fix or response verbs (Pay, Fix, Dispute).
- `src/_astro/src/components/game/certification-desk.tsx:30-37` reduces noncompliance to a hint line "open concern: ..."; nothing pins it, and a resolved item is indistinguishable from an open one.
- Deadlines are plain text: `journal-panel.tsx:364-388` and `office-dialog.tsx:629-655` show kind, days and amount with no act-by date grouping, no target record and no action; `programs-desk.tsx:639-674` links them only by a chosen record.
- There is no standing panel: `observe-views.ts:4736-4744` publishes only counterpartyId, score and band, dropping `lastReason`, violations and last update from `reputationReport` (`reputation.ts:478-505`).
- `src/_astro/src/components/game/manure-desk.tsx:52-55` groups arbitrary fields under "Compliance" but cannot say what a violation forbids or what it costs.
- The pollution rider premium (`waste-system.ts:882-900`) has no client component; `finance-desk.tsx:44` filters insurance records but never names a rider.
- `src/_astro/src/game/action-catalog.ts` has no compliance verb at all, so `file_report` (`compliance.ts:482`), `get_labour_compliance_status` (`:985`), `buy_ppe` (`:955`) and `reinstate_certification` (`:1036`) are reachable only through Manual or a matching quick-action chip.
- The AI cockpit's `decision-trace.ts:3-100` has no compliance or regulator domain, so filings and violations group under "other" in `decision-trace-panel.tsx:295-...`.

## Proposed UX

- **Regulator card (Guided, Programs desk header):** "Regulator (agency)" with standing "62/100 - Neutral", trusted-threshold progress "38 to Trusted", open items "2 violations - 1 filing due", and a one-line effect ("Neutral: standard terms; rider $420/yr").
- **Compliance center:** three tabs - Filings (period, due day, status, penalty if late, File), Inspections (date, readiness, Prepare), Violations (kind, severity, date, fine, fix, Respond). Each row carries a countdown and an action; the tab badge counts open items.
- **Violation card:** "Manure runoff - severe, day 37" with the fine, the standing delta already applied, the exact fix in plain words and three verbs: Pay, Fix, Dispute; it stays pinned until the item is resolved or disputed.
- **Inspection checklist:** categories with pass / gap / not applicable and a readiness percentage that updates as items are checked, plus a "what a pass changes" line; preparing charges nothing.
- **Standing panel:** score with band and threshold, a short cause history ("violation manure runoff -12 on day 37", "inspection passed +4"), and the effect rows for prices, terms and the pollution rider premium with the current band.
- **Compliance calendar:** deadline rows grouped This week / Next 30 days / Later with act-by dates, the affected record and a File or Prepare button.
- **Primary flow:** a deadline alert -> open the compliance center -> read the filing cost and standing effect -> File -> the row clears, standing posts a signed delta and the rider line updates -> when a violation lands, open it, read severity, fine and fix, then Fix or Dispute.
- **Empty states:** "No compliance items. Keep an eye on the calendar."; "No violations on record."; "No inspection scheduled."
- **Failure copy:** a late filing says "The filing is late. A penalty was posted." with File now; a violation says "Recorded: manure runoff, severe. Standing dropped 12 and a fine applies."

## Data and server needs

- Widen the community slice (`protocol.ts:937-941`) with a typed `regulatorStanding` object: score, band, threshold, filings due, open violations, resolved violations, next enabling tool and a bounded history of causes with signed deltas.
- Publish a compliance slice from `state.extendedSystems.compliance` (`observe.ts:3231-3234`): filings with period, due day and status; violations with kind, severity, day, fine cents, fix text and resolved/disputed; inspection schedule and readiness items.
- Surface the pollution rider (`waste-system.ts:882-900`) as an insurance line with premium cents, cap cents and the standing band that set it.
- Make compliance deadlines first-class in `context.deadlines` with `affectedIds`, an act-by day and an enabling tool, so `programs-desk.tsx` and the new calendar can link them instead of matching strings.
- Extend `PreviewResult` for `file_report` with cost, standing delta, fine avoided and the price or rider effect.
- Add a read-only `GET /api/sessions/:sessionId/compliance` so the center can refresh after Night without spending a tool round.

## Accessibility

- Standing is number plus band plus threshold text, and severity is always a word ("severe", "minor") beside the fine, never colour alone.
- The calendar has a list view and a keyboard path; every row is a real button with an accessible name that includes the item and its due day.
- Long regulator text is summarized first with a "Read full text" disclosure that keeps focus.
- Money uses one formatter and one unit across the card, the violation and the ledger.
- Reduced motion disables the readiness progress-ring animation and the standing delta tick; the values remain.
- Tabs follow the ARIA tabs pattern with arrow-key navigation, and the violation card's Pay is visually separated from Dispute.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has obligations beyond production - filings and inspections - and that prices can depend on standing.
- **Likely misconception:** compliance is a fine you pay after the fact. The calendar must show deadlines before they pass, and the standing panel must show the rider premium moving with the band.
- **First success:** file one report on time, watch the row clear and the standing delta post, then open the inspection checklist and see readiness.
- **Teaching order:** standing and the trusted threshold, filing on time, preparing for an inspection, responding to a violation, then the pollution rider.
- **Safe practice:** the inspection checklist and violation card are readable before any penalty, and preparing shows gaps without charging.

## Usability risks

- **Missing a deadline in a busy season** - prevention: the calendar groups filings and inspections with countdowns and act-by dates; recovery: File now accepts a late filing and shows the penalty that was posted.
- **Not connecting standing to money** - prevention: the standing panel shows the price and rider effect beside the band; recovery: the history lists what a recovery would restore.
- **Responding to a violation without the facts** - prevention: the violation card names cause, severity, fine and fix before any response; recovery: Dispute keeps the item open and never double-counts it.
- **Trust risk: two hits for one violation** - prevention: one card per violation id with a resolved state; recovery: the standing history shows a single signed delta and the engine's same-day suppression (`reputation.ts:215-243`) backs it.

## Emotional experience and pacing

- **Before:** a little anxiety - inspections are stressful.
- **During:** order and control, helped by a clear checklist and a countdown that is honest.
- **After:** relief and trust when standing holds; resolve when a violation is fixed.
- **Peak and ending:** the inspection readiness score going green is the peak; the rider premium dropping after recovery is the ending. Remove fear-mongering - no siren red, no vague "compliance failed" toast.

## Juice and feedback moments

- **Filing accepted** (level 2): the calendar row clears with a check and the standing delta ticks once; reduced motion: instant row update; sound: none.
- **Violation posted** (level 1): the card stays pinned with the severity word, fine and fix; reduced motion: same; sound: one low chime, opt-in.
- **Inspection readiness** (level 1): the checklist percentage updates as items are checked; reduced motion: text only; sound: none.

## Open questions

- Does a standing-driven rider premium change behaviour, or do players only feel it at renewal?
- Are students ready to read a violation severity scale, or does it need a worked example first?
- Should inspections be scheduled by the player or arrive as surprise events?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see standing, file a report and understand the cost without reading JSON.
- [ ] A violation names its cause, severity, fine and fix.
- [ ] Standing visibly affects prices, terms or the insurance rider.
- [ ] Late filings and inspections have visible consequences and recovery actions.
- [ ] A resolved violation is not double-counted.
- [ ] The regulator is presented as a working counterparty with no persona.

## Core dependencies (out of scope)

- Standing deltas, compliance factors, rider rates, violation marking and price effects are engine rules (`reputation.ts:215-243`, `waste-system.ts:882-900`). The UX presents them.
- The regulator is a reputation key with no named person in the catalog.
- No home-life or social dimension is simulated for the regulator.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_astro/src/game/counterparty-plan.ts:144-161` maps `regulatorStanding` into a row with only score and band; `counterparty-panel.tsx:190-197` renders only standing/band/reputation/blacklist lines, so the published `filings`, `openViolations` and `nextEnablingTool` from `reputation.ts:507-529` are dropped. - still open
  - `src/_astro/src/components/game/programs-desk.tsx:29-32` lumps programs, certifications, leases, audits and chains into one desk; no tab says which items are filings due, inspections scheduled or violations open, and `:530-535` counts applications and deadlines rather than compliance state. - still open
  - `src/_astro/src/components/game/programs-desk.tsx:106-365` renders financials, timeline, spot check, audit and NAV delta for a selected record, but there is no violation severity, fine, exact fix or response verbs (Pay, Fix, Dispute). - still open
  - `src/_astro/src/components/game/certification-desk.tsx:30-37` reduces noncompliance to a hint line "open concern: ..."; nothing pins it, and a resolved item is indistinguishable from an open one. - still open
  - Deadlines are plain text: `journal-panel.tsx:364-388` and `office-dialog.tsx:629-655` show kind, days and amount with no act-by date grouping, no target record and no action; `programs-desk.tsx:639-674` links them only by a chosen record. - still open
  - There is no standing panel: `observe-views.ts:4736-4744` publishes only counterpartyId, score and band, dropping `lastReason`, violations and last update from `reputationReport` (`reputation.ts:478-505`). - still open
  - `src/_astro/src/components/game/manure-desk.tsx:52-55` groups arbitrary fields under "Compliance" but cannot say what a violation forbids or what it costs. - still open
  - The pollution rider premium (`waste-system.ts:882-900`) has no client component; `finance-desk.tsx:44` filters insurance records but never names a rider. - still open
  - `src/_astro/src/game/action-catalog.ts` has no compliance verb at all, so `file_report` (`compliance.ts:482`), `get_labour_compliance_status` (`:985`), `buy_ppe` (`:955`) and `reinstate_certification` (`:1036`) are reachable only through Manual or a matching quick-action chip. - still open
  - The AI cockpit's `decision-trace.ts:3-100` has no compliance or regulator domain, so filings and violations group under "other" in `decision-trace-panel.tsx:295-...`. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
