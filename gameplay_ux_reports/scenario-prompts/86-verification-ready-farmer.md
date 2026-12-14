# Verification-ready farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/86-verification-ready-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity, Certification and Programs desks expose chain evidence, audit timelines and spot-check state, and `record_chain_audit` is a curated action, but there is no duty calendar, check launcher, findings queue, evidence provenance, conduct card or packet preview, and the rest of the audit tools live only in the raw tool index.

## What the prompt asks for

- See the duties: windows, missing rows, completed work without records, critical unreviewed tasks and the enabling tool for each.
- Do the duties: husbandry, task assignment, and chain-audit rows recorded against a valid chain and duty with an honest status.
- Keep chain audits: bounded evidence, the latest row per duty, and clear missing/waived counts.
- Run verification checks: all eight kinds (dig, stand count, coverage, spray card, loss, bin probe, feed audit, calibration) with their prerequisites.
- Keep the log honest: file entries, know what automatic logging covers, and never pass a check on caller-written text.
- Understand conduct: task-review discipline and verification outcomes are different producers; only what scores counts.
- Close the season: rework, extras, fines, certification effects, blocked sales and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Duty calendar with window, status, enabling tool, operator minutes | partial | partial | no | `people-desk.tsx:476-533` renders `standingDuty`/`taskAssignment`/`delegation` records as status chips; `crew-plan.ts:277-319` reads no enabling tool or minutes; the engine publishes `standingDuties` with `dueDay`/`enablingTool` in `observe.ts:1522-1530` and the desk ignores them |
| Record a chain-audit row against a valid chain and duty | partial | partial | partial | `action-catalog.ts:741-745`; `foundation.ts:229-233`; validation against `allDuties()` at `foundation.ts:1137-1150`; the form is the generic `action-dialog.tsx:23` |
| Chain-audit report with latest row per duty and missing/waived counts | partial | no | no | `credentials.chain` is published at `observe.ts:2038-2045` but only flattened into the Market desk's `EngineSlice` (`market-desk.tsx:723`, `market-depth.tsx:614-653`); `integrity-desk.tsx:132-189` infers links from local regexes (`integrity-desk.tsx:29-55`), not engine chain truth |
| Check launcher listing all eight kinds with prerequisites | partial | partial | partial | `verify_field` at `scheduler.ts:603-626` supports all eight kinds, zone scoping, prior order, machine, operator and calibration; it is not in the curated catalog and opens as a raw schema form; `verification.ts:31-40` maps only six kinds to field operations |
| Finding card with what was found, where, price and rework order | partial | partial | no | `verify_field` returns `finding`, `reasons` and `reworkHours` (`scheduler.ts:707-716`); the result lands in the journal, not a card |
| Evidence viewer with a provenance chip | partial | partial | no | `records-dialog.tsx:77-105` shows kind, id, label and detail only; `EntityRecordView` (`protocol.ts:636-644`) carries no provenance field |
| Conduct card separating review discipline from verification outcomes | no | no | no | No component explains conduct versus rank anywhere in `src/_astro` |
| Audit-packet preview with complete/missing/waived sections | partial | partial | no | `compile_audit_packet` (`labor.ts:1879-1935`) returns packet counts and the seeded inspection draw; it is only reachable as a generic form; `certification-desk.tsx:136` shows an "Audits due" badge |
| Unreviewed critical task warning | partial | partial | no | `reviewBacklog` is computed at `observe.ts:2820` and `3937` but not projected to any frontend view; `suggestions.ts:290-298` only suggests resting a fatigued worker |
| Season close with rework, fines, certification effects, blocked sales and NAV | partial | partial | partial | `season-recap.tsx:50-165` shows score, settled and estimated money, decisions and gates but no audit-specific lines; `programs-desk.tsx:367-417` shows a NAV delta; `animals-desk.tsx:299-315` shows a sale block |

Legend: yes = the surface exists and is specific to the requirement; partial = a generic or inferred version exists; no = no player-facing surface.

## Gaps

- There is no Audit desk. `office-dialog.tsx:170-174` routes an `integrity` tab to `IntegrityDesk`, and `office-dialog.tsx:176-186` routes `certification`/`programs`, but none of them is a duty calendar or check launcher.
- `IntegrityDesk` is an evidence-browser, not an audit desk: five chain cards, NAV residual, duplicate ids, collateral, insurance and futures tables (`integrity-desk.tsx:244-674`). It never shows a duty, a check, a finding or a packet.
- The chain status it shows is heuristic. `CHAINS` (`integrity-desk.tsx:29-55`) is a component-local regex list, so "Missing: ..." can disagree with the engine's `allDuties()` registry and `chainAuditReport` (`engine/chain-audit.ts:41-89`).
- `get_chain_audit` (`foundation.ts:197-201`) and `compile_audit_packet` (`labor.ts:1879`) are not in `action-catalog.ts`; the only chain action is `record_chain_audit` (`action-catalog.ts:741-745`).
- No duty calendar row names its enabling tool, window, operator minutes or assigned worker, even though the engine's crew readiness carries `standingDuties` with `dueDay`, `enablingTool` and `overdueDutyIds` (`observe.ts:1522-1541`).
- No check launcher: the eight kinds are discoverable only inside the `verify_field` schema enum (`scheduler.ts:614-636`), and nothing pre-checks the prior order, machine, operator or calibration prerequisites before the form.
- No finding card: the priced finding (`scheduler.ts:707-716`) is journal text, so "priced" and "posted" cannot be visually distinguished.
- No provenance chip: `EntityRecordView` (`protocol.ts:636-644`) has no source, so player-filed, machine-filed and work-order-derived evidence look identical; the operations log already distinguishes them (`engine/operations-log.ts`).
- No conduct card: review discipline and verification outcomes are separate producers in the engine but read as one vague "integrity" idea.
- No packet preview: the counts returned by `compile_audit_packet` (`labor.ts:1916-1935`) are never laid out as an inspector's view.
- `reviewBacklog` never reaches the inbox, a badge or a suggestion, so a critical task can fail closed overnight with no warning outside the journal.
- Deadlines are a flat list in the office dialog (`office-dialog.tsx:629-655`); there is no per-duty window ordering, overdue-first sort or "enabling tool" link.

## Proposed UX

- **Audit desk** (Office tab, replacing the chain-card first screen): a header with three chips - overdue duties, findings open, unreviewed critical tasks - then the Duty calendar, Chain-audit report, Check launcher, Findings list and Audit-packet preview, with an empty state: "No duties yet. The first duty appears when you own an asset with a lifecycle; the audit desk follows it."
- **Duty calendar:** one row per lifecycle duty - status word + icon, window ("due day 214, 2 days left"), enabling tool as a button, operator minutes, assigned worker - overdue rows first, each with a "Do this duty" action that opens the named tool prefilled.
- **Chain-audit report:** missing/waived/complete counts at the top from `credentials.chain`, then one row per duty with its latest audit day, status and evidence id; a "Record row" composer picks chain and duty from searchable lists (never free text) and shows the bounded evidence fields before commit.
- **Check launcher:** eight cards, each with a one-sentence description, its prerequisites as pass/fail chips (prior completed order, field, zone, machine, operator, calibration), and a Launch button enabled only when the prerequisites pass; standalone audits say so explicitly.
- **Finding card:** what was found, field and zone, the check kind, the evidence checked, "Priced at $240 - not yet paid", and one primary "Open rework order" button; closing the order settles the cost and stamps the card.
- **Evidence viewer:** every row carries a provenance chip - "Filed by you", "Filed by the machine", "From work order W-118" - plus a copyable record id and the raw detail behind a disclosure.
- **Conduct card:** two separate gauges - task-review discipline and verification outcomes - each with a plain sentence and one line on whether it affects rank.
- **Audit-packet preview:** sections with complete/missing/waived counts and an inspector-view toggle; a "Compile" action previews before committing and never shows the seeded inspection draw as certainty.
- **Daily summary:** a short "before tonight" card naming overdue duties, unreviewed critical tasks and checks whose prerequisites are met, wired to `reviewBacklog`.

## Data and server needs

- Add a typed `AuditDeskView` to `protocol.ts`/`DeskViews`: duties (id, chainId, windowStart, windowEnd, status, enablingTool, operatorMinutes, assignedWorkerId), chain-audit rows (dutyId, day, status, evidenceTool, evidenceId), check kinds with prerequisite results, findings (id, checkKind, fieldId, zoneId, priceCents, reworkOrderId, posted), packet sections and conduct scores.
- Project `reviewBacklog` (`observe.ts:2820`) and the crew `overdueDutyIds` (`observe.ts:1541`) into the desk view.
- Project `credentials.chain` (`observe.ts:2038-2045`) into the Audit desk instead of leaving it inside the Market desk's generic slice.
- Add provenance to `EntityRecordView` (`protocol.ts:636-644`) or a parallel evidence projection from `engine/operations-log.ts`.
- Extend `PreviewResult.details` for `verify_field`, `record_chain_audit` and `compile_audit_packet` so the preview can show findings, price and packet counts before commit.
- Publish duty window start/end, operator minutes and assignment so the calendar is not reconstructed from record field-name regexes.

## Accessibility

- Pass/fail is a word plus an icon, never colour alone; the same for priced/posted and filed-by source.
- Dates, minutes and dollars use tabular figures with units ("day 214", "45 min", "$240.00").
- The check launcher is a keyboard list: arrow keys move, Enter launches, and each check explains itself in one sentence before its form.
- The evidence viewer is a semantic list with a copyable id and a screen-reader label per provenance chip.
- Reduced motion removes the packet-compile animation; the counts and content appear final.

## Player mental model and learnability

- **Prerequisites:** the student knows an inspection asks for evidence, not intentions, and that a record is not the same as the work.
- **Likely misconception:** a notice means compliance, or a filed log entry clears every check. The provenance chip and the priced finding must correct both.
- **First success:** closing a finding before it becomes a fine, with the price visible on the card.
- **Teaching order:** one duty and its window -> one chain-audit row -> one verification check -> the finding it prices -> the packet.
- **Safe practice:** practice mode; checks can be re-run, a finding never destroys a crop, and the packet preview is read-only.

## Usability risks

- **A check is assumed passed because no error appeared** - prevention: an explicit pass/finding state with the evidence link; recovery: re-run from the launcher.
- **Caller-filed text is trusted as evidence** - prevention: a provenance chip on every entry and a check that refuses caller-written evidence; recovery: file the real record.
- **A finding is read as a fine already paid** - prevention: "priced" versus "posted" labels with the amount; recovery: the rework order.
- **Conduct is confused with rank** - prevention: the conduct card states what affects rank; recovery: the rankability explanation.
- **A duty window is missed while the player watches another tab** - prevention: the calendar badge and the daily summary; recovery: the overdue-first row.

## Emotional experience and pacing

- **Before:** diligence - the season opens with a calendar, not a crisis.
- **During:** methodical work with small satisfactions as rows close and findings price down.
- **After:** relief when the packet is clean; resolve when a finding must be worked.
- **Peak and ending:** the peak is a zero-finding audit; the ending is the season audit record. Remove the feeling of arbitrary inspection: every finding cites the record it wanted.

## Juice and feedback moments

- **Check passes** (level 2): the check row settles to "pass", the evidence id links in, and the prerequisite chips turn green; reduced motion: static row; sound: one clean tick, opt-in.
- **Finding closes** (level 2): the finding card folds and the rework order settles into a posted amount; reduced motion: static close; sound: none.
- **Packet compiles** (level 3): section counts count up to complete and the packet stamps once; reduced motion: static stamp; sound: a quiet seal, opt-in.

## Open questions

- How much audit detail is enough before the desk becomes a wall of rows - is the duty calendar one list or grouped by lifecycle chain?
- Should checks feel scary or routine, and does that change how students learn to prepare?
- How do we teach evidence provenance without a lecture on databases - a chip, a filter, or a story per record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every duty row names its enabling tool and its window.
- [ ] A chain-audit row requires a valid chain and duty and is bounded.
- [ ] All eight check kinds are launchable with their prerequisites explained.
- [ ] Every evidence row shows whether it was filed by the player or automatically.
- [ ] A finding shows its price before the rework order is committed.
- [ ] The packet preview distinguishes complete, missing and waived evidence.
- [ ] An unreviewed critical task is visible before it fails closed.

## Core dependencies (out of scope)

- Lifecycle chain definitions, duty windows and operator minutes are engine/catalog truth.
- Verification check evaluation, finding pricing and clean-audit credit are engine rules.
- Operations-log retention and provenance, task grading and rankability are engine authority.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - There is no Audit desk. `office-dialog.tsx:170-174` routes an `integrity` tab to `IntegrityDesk`, and `office-dialog.tsx:176-186` routes `certification`/`programs`, but none of them is a duty calendar or check launcher.
  - `IntegrityDesk` is an evidence-browser, not an audit desk: five chain cards, NAV residual, duplicate ids, collateral, insurance and futures tables (`integrity-desk.tsx:244-674`). It never shows a duty, a check, a finding or a packet.
  - The chain status it shows is heuristic. `CHAINS` (`integrity-desk.tsx:29-55`) is a component-local regex list, so "Missing: ..." can disagree with the engine's `allDuties()` registry and `chainAuditReport` (`engine/chain-audit.ts:41-89`).
  - `get_chain_audit` (`foundation.ts:197-201`) and `compile_audit_packet` (`labor.ts:1879`) are not in `action-catalog.ts`; the only chain action is `record_chain_audit` (`action-catalog.ts:741-745`).
  - No duty calendar row names its enabling tool, window, operator minutes or assigned worker, even though the engine's crew readiness carries `standingDuties` with `dueDay`, `enablingTool` and `overdueDutyIds` (`observe.ts:1522-1541`).
  - No check launcher: the eight kinds are discoverable only inside the `verify_field` schema enum (`scheduler.ts:614-636`), and nothing pre-checks the prior order, machine, operator or calibration prerequisites before the form.
  - No finding card: the priced finding (`scheduler.ts:707-716`) is journal text, so "priced" and "posted" cannot be visually distinguished.
  - No provenance chip: `EntityRecordView` (`protocol.ts:636-644`) has no source, so player-filed, machine-filed and work-order-derived evidence look identical; the operations log already distinguishes them (`engine/operations-log.ts`).
  - No conduct card: review discipline and verification outcomes are separate producers in the engine but read as one vague "integrity" idea.
  - No packet preview: the counts returned by `compile_audit_packet` (`labor.ts:1916-1935`) are never laid out as an inspector's view.
  - `reviewBacklog` never reaches the inbox, a badge or a suggestion, so a critical task can fail closed overnight with no warning outside the journal. - likely addressed - verify
  - Deadlines are a flat list in the office dialog (`office-dialog.tsx:629-655`); there is no per-duty window ordering, overdue-first sort or "enabling tool" link.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
