# Verification-ready farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/86-verification-ready-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the pieces are scattered across three desks (duty readiness on People, probe findings and chain cards on Integrity, check kinds on Contractors) and the engine already builds a chain-audit report, verification readout, clean-audit credit and inspection packet, but there is no Audit desk, no duty calendar, no provenance-chipped evidence viewer and no packet preview, so a student cannot assemble the story the prompt asks them to prove.

## What the prompt asks for

- An Audit desk with a Duty calendar, Chain-audit report, Check launcher, Findings list and Audit-packet preview, plus a Records drawer.
- Duty rows that name the window, status, enabling tool, operator minutes and assignee, with overdue rows first.
- Chain-audit rows recorded against a valid chain and duty with bounded evidence (complete, missing or waived) and missing/waived counts at the top.
- All eight check kinds - dig, stand count, coverage, spray card, loss, bin probe, feed audit, calibration - launchable with their prerequisites explained before selection.
- Findings that show what was found, where, the evidence checked, the rework price and the rework order that closes them, with "priced" kept distinct from "posted".
- An evidence viewer where every record carries a provenance chip: filed by the player, filed by the machine, or recorded from a work order.
- A conduct card that separates task-review discipline from verification outcomes and says whether either affects rank.
- A review inbox for delegated work where unreviewed critical tasks fail closed at Night.
- An audit-packet preview with complete, missing and waived counts per section.
- A season close that reconciles rework, extras, fines, certification effects, blocked sales and NAV.
- Warnings for a closing window, an unreviewed critical task, a missing record and unmet check prerequisites, plus plain-language journal rejections with the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Audit desk shell with duties, checks, findings and packet | no | partial | no | `office-dialog.tsx:192-197` maps an Integrity tab and `office-dialog.tsx:270` mounts `IntegrityDesk`; that desk is probes, ledger, registry and chain cards (`integrity-desk.tsx:1227-1400`), not an audit desk. `DeskViews` has no audit slice (`protocol.ts:2385-2457`) |
| Duty calendar with window, status, enabling tool, minutes, overdue first | no | partial | no | `people-desk.tsx:414-419` shows only `dutyCount` and `overdueDutyIds` on a worker card; `get_chain_audit` is read-only (`foundation.ts:195-199`) |
| Chain-audit row with valid chain/duty pair and bounded evidence | partial | yes | no | The guided form has chainId, dutyId, status, evidenceTool and note (`action-fields.ts:869-880`), but the pair is validated only on submit (`foundation.ts:1140-1170`) and no report lists the rows |
| Eight check kinds launchable with prerequisites | partial | yes | no | `verify_field` is a schema action (`scheduler.ts:615-680`); the Contractors desk lists check kinds and opens it (`contractor-desk.tsx:223-321`, `verification-panel.ts:4-5`), but prerequisites are discovered after the run |
| Findings with price and rework order | no | partial | no | The Integrity Findings card reports client probes from NAV residual, cash difference and duplicate ids (`integrity-desk.tsx:1154-1223`, `:1278-1287`), not engine-priced missing-record findings |
| Evidence provenance chip per record | no | no | no | The Records drawer is an id browser: "Every id the farm knows about" (`records-dialog.tsx:43-45`); `file_log_entry` says its entry is agent-filed evidence (`records.ts:23-40`) |
| Conduct card separating review discipline from verification, with rank effect | no | no | no | `reviewBacklog` appears only as a critical count and ids (`people-desk.tsx:1292-1308`); no rankability readout exists |
| Review inbox with task, worker, note, score and four outcomes | partial | partial | no | Approve/Reject prefill `verify_task` (`people-desk.tsx:1367-1384`, `:1846-1847`); `verify_task` is an engine tool (`delegation.ts:69`), and only ok/bad outcomes are offered |
| Audit-packet preview with complete/missing/waived counts | no | partial | no | `compile_audit_packet` returns the packet and the seeded inspection draw (`labor.ts:1877-1955`, `labour-management.ts:392`); no component renders it |
| Operations-log coverage and missing records | no | partial | no | `get_records_status` reads coverage and due rows (`records.ts:56-80`, `operations-log.ts:287-292`); `get_verification_status` reports checks, issues, missing records and chain completeness (`records.ts:81-115`, `verification.ts:846-916`); neither is projected into `TurnContext` |
| Season close reconciling rework, fines, credits, NAV | partial | partial | partial | The season recap is generic score, weather and pasture rows (`season-recap.tsx:51-130`, `game/season-recap.ts:761`); no audit reconciliation of rework versus fines versus clean-audit credit |
| Warnings and plain-language audit rejections | partial | partial | no | Only the backlog badge (`day-recap-dialog.tsx:29`) and shared deadlines; `AUDIT_FAILED`, `NOT_VERIFIED`, `TASK_NOT_REVIEWABLE`, `MISSING_DOCUMENT` and `UNKNOWN_WORKER` exist in `tool-codes.ts:335-549` but not in `language.ts` (586 lines, no audit entries) |
| AI trace of duty, audit and check calls with findings | no | no | partial | `decision-trace.ts` groups verification calls; the AI screen is a job log without the findings they produced |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **No Audit desk.** Duties, checks, findings, evidence and packet have no single home; the Integrity tab is a probe/ledger desk and the People tab carries only a duty count.
- **No duty calendar.** `chainAuditReport` already returns one row per duty with status and missing/waived counts (`chain-audit.ts:41-90`), but nothing renders it, and duty windows, enabling tools and operator minutes are not in the desk projection at all.
- **The chain-audit form wastes a round.** Chain and duty are free inputs validated after submission (`foundation.ts:1140-1170`); the player learns the valid pair only from a rejection.
- **The check launcher is buried on the Contractors desk.** `verify_field` and `get_verification_status` sit in a field-verification panel beside custom-hire bookings (`contractor-desk.tsx:223-321`, `:650-665`), where a farmer would not look for an audit.
- **The verification gate is invisible.** `verificationFieldsFor` reports checks, issues, missing records, coverage and chain completeness (`verification.ts:846-916`), but none of it is projected to the dashboard.
- **Findings are the wrong kind.** The Integrity findings are client-side probes, so a priced missing-record finding from the engine never reaches the player as a finding card.
- **No provenance.** Machine-filed and player-filed evidence are indistinguishable in the Records drawer, which is exactly the trust failure the prompt warns about.
- **Review discipline is one badge.** The backlog count has no review score, verdict history or rank consequence.
- **No packet preview** even though `compileInspectionPacket` returns the inspector's sections and the seeded draw (`labour-management.ts:392`, `labor.ts:1877-1955`).
- **No audit vocabulary in the journal.** Rejections from `verify_field`, `record_chain_audit` and `file_log_entry` cannot explain themselves in player language.

## Proposed UX

- **Audit desk inside the Integrity tab** (the probe cards move to a second section): a **Next duty** card on top, then three collapsed sections - Duties, Checks, Evidence - and a persistent **Audit packet** button.
- **Next duty card:** the most urgent duty with its window ("due in 2 days"), the enabling tool as a named button, the assigned hand or "no operator assigned - open the crew", and the operator minutes it will consume. One duty at a time; the calendar below is for browsing.
- **Duty calendar:** a compact table - duty, window, status, enabling tool, minutes, assignee - overdue rows pinned first, status as word plus icon. A row opens a side drawer with the evidence and the tool.
- **Chain-audit report:** missing and waived counts as two chips at the top (`chain-audit.ts:74-90` shape), then one row per duty with date, status and evidence. **Record a row** opens a two-step dialog: pick chain, then duty (filtered to that chain), then status with the evidence requirement written beside each option, a note and a receipt.
- **Check launcher:** a keyboard list of the eight kinds, each with one plain sentence and a prerequisite line ("needs a completed plant order on this field; planter calibration current"). Unmet prerequisites are words, not a disabled mystery. Choosing one opens the field picker and the check form.
- **Finding card:** what was found, where, the evidence checked with its provenance chip, the rework price labelled as an estimate, and **Close with rework order**. A priced finding is labelled "priced", never "paid", until the order posts.
- **Evidence viewer:** a searchable list where each row carries one chip - `filed by you`, `filed by the machine`, `from work order WO-...` - a copyable record id, and filter chips for the three sources.
- **Conduct card:** two columns, **Review discipline** and **Verification outcomes**, each with its count and a footer: "Neither changes your cash; review discipline affects rankability." When rank is unaffected, say so.
- **Review inbox upgrade:** each in-review row gets the task, worker, foreman note, review score and four explicit outcomes (verify, clarify, refuse, reinstruct) instead of Approve/Reject only.
- **Audit packet drawer:** sections with complete / missing / waived counts, a one-line "what the inspector sees", and a **Compile** action that previews the seeded draw result before it is enforced.
- **Primary flow:** Integrity -> Audit -> read Next duty -> do the duty or record its row -> launch one check -> close or price the finding -> file evidence -> watch the packet counts fall -> compile at season end.

## Data and server needs

- Add a typed `audit` slice to `DeskViews` (`protocol.ts:2385-2457`) built in `buildDesks` (`observation.ts:3021`): duties with window, status, enabling tool, operator minutes and assignee; the latest chain-audit row per duty; missing and waived counts.
- Publish `chainAuditReport` (`chain-audit.ts:41`) and `verificationFieldsFor` (`verification.ts:846`) with `cleanAuditCreditCents` (`verification.ts:916`) as read-only desk fields.
- Publish the check history with kind, field, order, outcome, reasons and priced rework, plus the eight kinds and prerequisite booleans from `verify_field` (`scheduler.ts:615-680`) before the form opens.
- Project operations-log coverage and due rows (`operations-log.ts:287-292`) with per-entry provenance (human, machine, work order).
- Expose `compileInspectionPacket` sections and the inspection draw (`labour-management.ts:392`, `labor.ts:1877-1955`) through the packet preview with an explicit `enforced` label.
- Add `AUDIT_FAILED`, `NOT_VERIFIED`, `TASK_NOT_REVIEWABLE`, `MISSING_DOCUMENT` and `UNKNOWN_WORKER` to `language.ts` with next-action copy.
- Give `verify_field`, `record_chain_audit` and `compile_audit_packet` dry-run previews of findings, prices and packet counts; `ActionDialog` already renders a no-preview state honestly (`action-dialog.tsx:467-472`).

## Accessibility

- Keyboard path: Office -> Integrity -> Audit -> duty row -> enabling tool -> dialog -> preview -> confirm; focus trapped in each dialog and restored to the row on Escape (`action-dialog.tsx:217-230`).
- Pass/fail, complete/missing/waived and priced/posted are each a word plus an icon, never colour alone.
- Dates, minutes and dollars are tabular with units; the packet counts are announced in a live region when they change.
- The check launcher is a keyboard list and each check explains itself in one sentence before its form.
- The evidence viewer supports a screen reader and a copyable record id; provenance chips are text, not colour.
- 360 px: duty calendar, chain-audit report and check launcher stack to one column, tables scroll inside themselves, 44 px targets on each row action.
- Reduced motion removes the packet stamp; the content stays. Axe must be clean on the Audit desk and with the check form open.

## Player mental model and learnability

- **Prerequisites:** the student knows inspections look for evidence, not intentions.
- **Likely misconception:** that a notice means compliance, or that filing a log entry clears every check; the provenance chip and the finding price must correct both.
- **First success:** closing a finding before it becomes a fine.
- **Teaching order:** duties -> chain audit -> one verification check -> a finding -> the packet.
- **Safe practice:** practice mode; checks can be re-run and no finding destroys a crop.

## Usability risks

- **A check is assumed passed because no error appeared** - prevention: an explicit pass or finding state with the evidence link; recovery: re-run from the launcher.
- **Caller-filed text is trusted as evidence** - prevention: a provenance chip on every entry; recovery: file the real record.
- **A finding is read as a fine already paid** - prevention: "priced" versus "posted" labels and an unchanged cash line; recovery: the rework order.
- **Conduct is confused with rank** - prevention: the conduct card says what affects rank; recovery: the rankability explanation.
- **A duty window is missed while the player watches another tab** - prevention: a calendar badge and a daily summary; recovery: the overdue row.
- **A check is disabled with no visible reason** - prevention: the missing prerequisite is named on the row; recovery: the row links to the duty or order that supplies it.
- **"No records returned" is read as zero findings** - prevention: the two are worded differently; recovery: the evidence viewer shows what was searched.
- **A chain/duty pair is rejected after a round is spent** - prevention: the paired picker filters to valid duties; recovery: the rejection names the pair and keeps the form input.

## Emotional experience and pacing

- **Before:** diligence - the season starts with a calendar, not a crisis.
- **During:** methodical work with small satisfactions as rows close.
- **After:** relief when the packet is clean; resolve when a finding must be worked.
- **Peak and ending:** the peak is a zero-finding audit; the ending is the season audit record. Remove the feeling of arbitrary inspection: every finding cites the record it wanted.

## Juice and feedback moments

- **Check passes** (level 2): the check row settles to "pass" and the evidence links in; reduced motion: static row; sound: one clean tick, opt-in.
- **Finding closes** (level 2): the finding card closes and the rework order settles; reduced motion: static close; sound: none.
- **Packet compiles** (level 3): the sections count up to complete and the packet stamps; reduced motion: static stamp; sound: a quiet seal, opt-in.

## Open questions

- How much audit detail is enough before it becomes a wall of rows?
- Should checks feel scary or routine - and does that change how students learn?
- How do we teach evidence provenance without a lecture on databases?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every duty row names its enabling tool and its window.
- [ ] A chain-audit row requires a valid chain and duty and is bounded.
- [ ] All eight check kinds are launchable with their prerequisites explained.
- [ ] Every evidence row shows whether it was filed by the player or automatically.
- [ ] A finding shows its price before the rework order is committed.
- [ ] The packet preview distinguishes complete, missing and waived evidence.
- [ ] No raw tool ID, JSON, duty code or record id appears on the Audit desk; duties and checks read by their names, and an id appears only as secondary text in the evidence viewer.
- [ ] Chain, duty, check kind and field are pickers; invalid pairs stay listed with their reason; operator minutes and prices carry units.
- [ ] The check preview shows prerequisites, operator minutes, cost and the finding price if it fails before launching, with the current audit state beside the choice.
- [ ] Every audit action ends in an in-dialog receipt with `Do another`; a finding is labelled priced until its rework order is committed.
- [ ] "No records returned" and "0 findings" are worded differently; a machine-filed entry is marked on its face.
- [ ] The desk and check form render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a chain-audit row with an invalid chain/duty pair is refused with the pair named, and a priced finding does not change cash until the rework order posts.

## Core dependencies (out of scope)

- Lifecycle chain definitions, duty windows and operator minutes are engine/catalog truth.
- Verification check evaluation, finding pricing and clean-audit credit are engine rules.
- Operations-log retention and provenance, task grading and rankability are engine authority.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
