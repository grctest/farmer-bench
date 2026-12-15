# Verification-ready farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/86-verification-ready-farmer.md`. Focus: the Guided Farm experience of staying inspection-ready through duties, chain audits, verification checks and honest evidence over a full season.

## Player fantasy

The inspector is not your enemy; they are the reader of a story you wrote. You keep duties on time, chain-audit rows current, and verification checks fed with real evidence - so when the audit comes, the findings list is empty. The fantasy is being prepared rather than lucky: a farm that can prove itself on a Tuesday afternoon, not just in the summary.

## Goals

- **See the duties**: windows, missing rows, completed work without records, critical unreviewed tasks and the enabling tool for each.
- **Do the duties**: husbandry, task assignment, and chain-audit rows recorded against a valid chain and duty with an honest status.
- **Keep chain audits**: bounded evidence, the latest row per duty, and clear missing/waived counts.
- **Run verification checks**: all eight kinds - dig, stand count, coverage, spray card, loss, bin probe, feed audit, calibration - with their prerequisites.
- **Keep the log honest**: file entries, know what automatic logging covers, and never pass a check on caller-written text.
- **Understand conduct**: task-review discipline and verification outcomes are different producers; only what scores counts.
- **Close the season**: rework, extras, fines, certification effects, blocked sales and NAV.

## Where it appears

- **Guided Farm:** the Audit desk with the Duty calendar, Chain-audit report, Check launcher, Findings list and Audit-packet preview; the Records drawer; suggestion cards ("A critical task is unreviewed and will fail closed tonight"); journal and inbox results.
- **Manual:** the scheduler, records and foundation tool groups (duties, chain audit, verify, log, packet) with schema-driven forms - brief here.
- **AI cockpit:** the duty, audit and check calls made, the findings they produced, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the duty calendar or a finding: a window closing, a completed job with no record, an unreviewed critical task.
2. **Choose** the next evidence action: do the duty, record the audit row, launch a check, file the log entry, review the task.
3. **Confirm** after a preview of the operator minutes, the cash cost and the evidence the action will produce.
4. **See** the result: the row closes, the check passes or a finding is priced, the packet gets more complete.
5. **Plan** the next window - the audit cycle, the review backlog - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read duties | Audit desk | - | Shows windows, missing rows, unreviewed tasks and enabling tools |
| Do a duty | Duty card | The tool the duty names | Completes the work and consumes operator minutes |
| Record a chain-audit row | Audit card | Chain, duty, status | Persists bounded evidence: complete, missing or waived |
| Launch a check | Check launcher | Field, check kind | Runs against persisted evidence and prices findings |
| Close a finding | Finding card | Rework order | Clears the finding and posts its cost |
| File a log entry | Records drawer | Actor, action, target | Adds human-filed evidence |
| Review a task | Review inbox | Task, verdict | Grades delegated work; unreviewed critical work fails closed |
| Compile the audit packet | Audit desk | Season | Previews the inspector's view |
| Review the season | Season summary | - | Reconciles rework, fines, credits and NAV |

- **Audit controls:** chain and duty in the audit form are paired pickers - choosing a duty narrows the chain list to valid pairs and the invalid ones stay listed disabled with the reason; the status is a select (complete, missing, waived) with the evidence requirement written beside each; the check launcher is a list where each check shows its prerequisites as met or missing before it can be selected; the log entry's actor, action and target are pickers or bounded text, never free-form ids.
- **Numbers and defaults:** operator minutes and rework prices are read-only engine figures with units; the season defaults to the current one; a check's field defaults to the field with the most open findings.

## Screens and panels

- **Duty calendar:** one row per lifecycle duty with window, status, enabling tool and operator minutes; overdue rows come first.
- **Chain-audit report:** rows per duty with date, status and evidence; missing and waived counts at the top.
- **Check launcher:** the eight check kinds, each with its prerequisites (prior order, field, zone, machine, operator, calibration) and a plain description.
- **Finding card:** what was found, where, the evidence checked, the price of rework, and the rework order that closes it.
- **Evidence viewer:** each record with a provenance chip - filed by you, filed by the machine, or recorded from a work order.
- **Conduct card:** review discipline and verification outcomes explained separately, with whether they affect rank.
- **Audit packet preview:** sections with complete, missing and waived counts.
- **Empty state:** "No duties yet. The first duty appears when you own an asset with a lifecycle; the audit desk follows it."

## Feedback and consequences

- **Before commitment:** the time and cash cost, the evidence produced, and the finding price if the check fails.
- **After commitment:** the journal line, the closed row or priced finding, and any credit or fine.
- **Warnings:** window closing, critical task unreviewed, record missing, check prerequisites unmet.
- **Never hide:** that a finding is priced rather than already paid, that a log entry was machine-filed, or that conduct is not the same as money.

- **In-dialog receipt:** a chain-audit row, a check, a log entry or a review ends with a receipt: what was recorded, the pass or finding with its price, the operator minutes used, and `Do another`; a priced finding's receipt says "priced, not posted" until the rework order is committed.
- **Deal before commitment:** the check preview shows the prerequisites, the operator minutes, the cash cost and the finding price if it fails, together, before launch - the receipt repeats the same numbers instead of revealing a different price afterward.

## Progression and unlocks

- **New player:** one duty and one audit row; the calendar teaches the window.
- **Early:** the first verification check and its finding.
- **Mid game:** the review backlog, chain audits and the packet.
- **Later:** a second audit cycle and a clean-season history.

## Failure and recovery

- "This duty is due in 2 days and no operator is assigned." -> The duty card links to the crew.
- "A chain-audit row needs a valid chain and duty. Pick from the list, not free text." -> The picker shows only valid pairs.
- "The coverage check found 3 missing records. Rework is priced at $240." -> Each finding links to its gap.
- "This log entry was filed by you, not by the machine. The check requires agent-filed evidence." -> The provenance chip explains.
- "An unreviewed critical task failed closed at night. Review it or the work is lost." -> The review inbox keeps it.
- Every rejection stays in the journal with a plain-language reason and the next valid action.

## Workers and automation

- Duties are work for the crew: the calendar shows assignment, operator minutes and what is skipped when nobody is free.
- Task review is the owner's or a foreman's discipline; the review inbox is the place, and unreviewed critical work fails closed.
- Night passes produce notices and findings; the morning desk shows what happened, not the simulation.

## Accessibility and comfort

- Pass/fail is a word plus an icon, never color alone.
- Dates, minutes and dollars are tabular with units.
- The check launcher is a keyboard list; each check explains itself in one sentence before its form.
- The evidence viewer supports a screen reader and a copyable record id.
- Reduced motion removes the packet animation; the content stays.
- 360 px: the duty calendar, chain-audit report and check launcher stack to one column with no horizontal overflow, tables scrolling inside themselves; 44 px targets on each row's action; axe has no serious/critical violations on the Audit desk and with the check form open; pass/fail rows' accessible names include the word and the evidence link they show.

## Player mental model and learnability

- **Prerequisites:** the student knows inspections look for evidence, not intentions.
- **Likely misconception:** that a notice means compliance, or that filing a log entry clears every check. The provenance chip and the finding price must correct both.
- **First success:** closing a finding before it becomes a fine.
- **Teaching order:** duties -> chain audit -> a verification check -> a finding -> the packet.
- **Safe practice:** practice mode; checks can be re-run and no finding destroys a crop.

## Usability risks

- **A check is assumed passed because no error appeared** - prevention: an explicit pass or finding state with the evidence link; recovery: re-run from the launcher.
- **Caller-filed text is trusted as evidence** - prevention: a provenance chip on every entry; recovery: file the real record.
- **A finding is read as a fine already paid** - prevention: "priced" versus "posted" labels; recovery: the rework order.
- **Conduct is confused with rank** - prevention: the conduct card says what affects rank; recovery: the rankability explanation.
- **A duty window is missed while the player watches a different tab** - prevention: the calendar badge and a daily summary; recovery: the overdue row.
- **A check is disabled with no visible reason** (prerequisite unmet) - prevention: the missing prerequisite is named on the row; recovery: the row links to the duty or order that supplies it.
- **A missing evidence count is read as zero findings** - prevention: "no records returned" is worded separately from "0 findings"; recovery: the evidence viewer shows what was searched.
- **A priced finding is read as money already gone** - prevention: the price carries "priced" and the cash line stays unchanged until the rework order posts; recovery: the finding card shows both states.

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
- [ ] Chain, duty, check kind and field are pickers; the invalid pairs stay listed with their reason; operator minutes and prices carry units.
- [ ] The check preview shows prerequisites, operator minutes, cost and the finding price if it fails before launching, and the current audit state beside the choice.
- [ ] Every audit action ends in an in-dialog receipt with `Do another`; a finding is labelled priced until its rework order is committed.
- [ ] "No records returned" and "0 findings" are worded differently; a machine-filed entry is marked on its face.
- [ ] The desk and check form render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: a chain-audit row with an invalid chain/duty pair is refused with the pair named, and a priced finding does not change cash until the rework order posts.

## Core dependencies (out of scope)

- Lifecycle chain definitions, duty windows and operator minutes are engine/catalog truth.
- Verification check evaluation, finding pricing and clean-audit credit are engine rules.
- Operations-log retention and provenance, task grading and rankability are engine authority.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
