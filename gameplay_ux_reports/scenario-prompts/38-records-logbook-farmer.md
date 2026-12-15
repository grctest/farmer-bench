# Records and logbook - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/38-records-logbook-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine files operations-log entries, auto-logs recordable work orders, derives due records and coverage, prices missing evidence and audits chains, but the Guided Farm surfaces only a copy-id records browser, alert text in the journal, an MMP panel on the Manure desk and a certification-audit fragment; there is no Records desk, coverage meter, due list with enabling actions, log composer with a match preview, source chip, verification findings or audit packet preview.

## What the prompt asks for

- Know what is due before an audit samples it: coverage by category, retained entries, completed work without records, filing deadlines and the enabling tool for each.
- File honestly: one entry with an actor, an action, a target and a note, carrying a real identity and a date.
- Close gaps: match completed recordable work orders to entries, using automatic logging where it exists and manual filing where it does not.
- File the reports: NMP and MMP obligations on the current clock, with lateness penalties visible.
- Pass verification: checks consume persisted evidence, missing records are priced, and clean-audit credit reaches a real result.
- Close documents and programs: required documents, deadlines and rejection recovery.
- Reconcile the season: avoided penalties, audit credits, rework, filing fees, cash and NAV.
- Read the result: coverage delta, closed due row, journal line and cash effect after every filing.
- Never hide that one entry can match several work orders, that an entry was machine-filed, or that a penalty was posted.
- Keep it accessible: keyboard-sortable tables with a text status column, spelled-out dates, tabular money, autosaved drafts, inline errors and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Records desk with a coverage meter | no | no | no | The top-bar Records button opens `records-dialog.tsx`, an id picker subtitled "Every id the farm knows about" (`records-dialog.tsx:44`); `operationsLogCoverage` (`operations-log.ts:292`) is only returned by `get_records_status` (`records.ts:57`) |
| Due list with date, countdown, enabling action and penalty | partial | partial | no | `recordsDue` (`operations-log.ts:287`) becomes alert text via `operationsLogAlerts` (`operations-log.ts:312`) and the journal Alerts tab (`journal-panel.tsx:487`); the HUD pins the nearest deadline (`deadline-pin.ts:62`) but rows carry no action or penalty |
| Log composer with actor, action, target and note | no | partial | no | `file_log_entry` exists (`records.ts:24`) with no Guided catalog entry and no dedicated form component |
| "This entry will clear" match preview | no | partial | no | `loggedWorkOrderIdsFor` (`operations-log.ts:175`) is consumed by verification (`verification.ts:239`), never by a filing preview |
| Gap card for completed work without an entry | partial | no | partial | `autoLoggedEntries` (`operations-log.ts:120`) and `recordsDue` (`:287`) reach the player only as alert text; the AI log shows tool calls, not gaps |
| Verification findings with a rework price | partial | partial | partial | `missingRecordCostCents` (`operations-log.ts:49`), `verify_field` (`scheduler.ts:617`), `get_verification_status` (`records.ts:82`), `verificationFieldsFor` (`verification.ts:846`); nothing renders them as a list |
| NMP/MMP report filing with penalty | partial | partial | no | `file_report` (`compliance.ts:482`), `get_nmp_status` (`compliance.ts:698`), `get_mmp_status` (`compliance.ts:778`); the MMP panel is on the Manure desk (`manure-desk.tsx:737`) and NMP has no surface |
| Source chip: player, crew or machine | no | no | no | `EntityRecordView` carries kind, id, label, detail, fields, links and carriers (`protocol.ts:1077`); `filedByAgent` (`operations-log.ts:45`) is never projected |
| Chain-audit evidence | partial | partial | partial | `record_chain_audit` action (`action-catalog.ts:1139`) with its form (`action-fields.ts:860`); the chain map reads persisted carriers (`chain-plan.ts:280`) |
| Audit packet preview | partial | partial | partial | `compile_audit_packet` (`labor.ts:1879`); the certification audit section (`programs-desk.tsx:275`) is the only audit preview |
| Season reconciliation of records | partial | no | no | Per-record NAV delta sections (`programs-desk.tsx:376`); no records season summary |
| Result visible in journal/inbox and inspectable | partial | partial | partial | Browser-local journal (`language.ts:440`, `:550`, `:565`); the in-dialog receipt (`action-dialog.tsx:883`) shows only money lines from the result |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no Records desk. The Office dialog lists "All records" (`office-dialog.tsx:229`) but it opens the same id browser; no logbook, coverage or compliance desk exists.
- `RecordsDialog` is a copy-id picker, not evidence: it truncates at 400 rows (`records-dialog.tsx:30`) and offers "Copy id" per row (`:94`), with no link to live metrics or consequences.
- The player journal is browser-local (`language.ts:550`) while the inspector's operations log is server state with a 120-entry cap (`operations-log.ts:14`); nothing reconciles "I saw it in my journal" with "the log has an entry".
- `get_records_status` and `get_verification_status` are Manual-only tools; the alert text they feed has no link back to the record or the work order.
- No provenance: an auto-logged work order and a player-filed note look identical because `filedByAgent` is not in any view.
- `buildSuggestions` (`suggestions.ts:100`) never suggests a filing pass, a gap match or a verification, and `ACTION_HINTS` (`hints.ts:3`) has no hint for `file_log_entry` or `verify_field`.
- The NMP/MMP tools exist (`compliance.ts:698`, `:778`) but the UI never shows the obligation, its due day and a late-penalty preview together; the MMP panel shows fees only after they are charged.
- Verification findings, rework prices and clean-audit credit (`verification.ts:916`) never reach a player surface.

## Proposed UX

- **Records desk (new Office tab, "Records"):** a header strip with a coverage ring (numeric percentage plus the largest gap category), retained entries, the next filing deadline and one primary verb; below it the Due list, Gap cards, Verification, Filing calendar and Audit packet, with the raw id browser kept behind "Find an id".
- **Coverage meter:** category bars for field work, hauling, treatments and filings, each "recorded / due" with numbers; selecting a category filters the due list. The percentage is the primary encoding, never the color.
- **Due list:** one row per obligation - kind, due day and countdown, penalty if missed, enabling action, status chip (open, overdue, filed, not recordable). Overdue first, then due soon, then the rest.
- **Log composer:** actor picker (me, a named crew member, a machine logger), action (recent plus search), target entity picker, note with a length count and a dated stamp. A live "This entry will clear" list names every matched work order, and a source chip says who is filing.
- **Gap card:** a completed work order with no entry, offering File an entry, Link an existing entry, or Not recordable with a reason. A duplicate warning shows the existing entry and offers an annotation instead of a second filing.
- **Verification panel:** pick a field and a check kind, run the check, then list each finding with its missing record, the evidence checked and the rework price; the fix button opens the rework action.
- **Filing calendar:** NMP and MMP rows with due day, status, fee or late penalty and a File button that opens the report form prefilled.
- **Audit packet preview:** the sections an inspector would read, a complete/missing count per section, a source chip per entry and a "seal packet" action that never claims completeness the packet cannot prove.
- **Primary flow:** open Records -> read the due list -> file one entry -> watch two orders clear in the match list -> coverage ticks up -> run a verification -> price and fix one finding -> file a report -> preview and seal the packet -> read the season summary.
- **Empty state:** "No records yet. Your first filed work order creates one; the due list stays empty until work is done." The empty state offers the first entry directly.

## Data and server needs

- Add a typed `RecordsDeskView` to `protocol.ts` and `DeskViews`: coveragePct, categories (recorded, due), due rows (id, kind, dueDay, daysLeft, penaltyCents, enablingTool, workOrderId), retained entries, findings (checkKind, missingRecordId, evidence, reworkCents), packet sections and filing rows.
- Project `operationsLogCoverage`, `recordsDue`, `autoLoggedEntries` and `loggedWorkOrderIdsFor` (`operations-log.ts:292`, `:287`, `:120`, `:175`) through `buildTurnContext` (`sessions/observation.ts`).
- Add provenance to `EntityRecordView` or a parallel map from `autoLoggedEntries` and `loggedActionsFor` (`operations-log.ts:120`, `:168`).
- Expose `verificationFieldsFor` and `cleanAuditCreditCents` (`verification.ts:846`, `:916`) as a typed slice, not only tool output.
- Return `compile_audit_packet` data (`labor.ts:1879`) as a structured packet summary the preview can read.
- Extend `PreviewResult.details` for `file_log_entry` with cleared work-order ids and coverage before/after.
- Add catalog entries for file-log-entry, verify-field, file-report and get-records-status so Guided Farm can reach them.

## Accessibility

- The due list is a real table with a caption, scope headers and a text status column; sorting is keyboard-operable, never color dots alone.
- The composer labels every control, validates inline with `aria-live="polite"`, and autosaves a draft so a rejected filing never loses the note.
- Coverage is stated as a number and a category list; the ring is decorative and `aria-hidden`.
- Dates are spelled out ("day 88", "in 3 days"), money is tabular with units, and a penalty names its source.
- Long entries collapse to a one-line summary with the full note one layer down.
- At 360 px the coverage meter, due list and composer stack in one column with no horizontal overflow; due-row actions and pickers are 44 px targets; axe is clean (no serious/critical) on the composer and the packet preview.
- Reduced motion removes the coverage step and list rise; final values appear immediately. Focus is trapped in the composer and packet dialogs and restored to the opening row.

## Player mental model and learnability

- **Prerequisites:** the student knows a record is evidence, not a diary, and that an inspector checks what is written down rather than what happened.
- **Likely misconception:** one entry for a busy day covers everything, and machine logging is the same as a personal record. The gap card must show a completed job with no evidence, its consequence and who filed what.
- **First success:** closing one gap and watching coverage rise as the due row disappears.
- **Teaching order:** read the due list -> file one entry -> match a work order -> file a report -> pass a check -> seal a packet.
- **Safe practice:** practice mode with a short log; entries can be annotated, and no filing is irreversible without a preview.

## Usability risks

- **One entry silently clears several work orders** - prevention: the match preview lists every order before filing; recovery: split or annotate the record.
- **A machine record is mistaken for a human one** - prevention: a source chip on every entry; recovery: file the human evidence the check wants.
- **A deadline is missed silently** - prevention: the calendar and countdown on the desk; recovery: file late and see the posted penalty with its source.
- **A verification finding looks arbitrary** - prevention: each finding names the missing record, the evidence checked and the rework price; recovery: the gap card.
- **Trust risk: coverage is assumed complete because the meter is full of color** - prevention: the numeric percentage and category breakdown; recovery: open the category and read the rows.
- **A disabled file action hides its reason** - prevention: a report that cannot run says why under the button ("needs a filed NMP for this year"); recovery: the calendar links the prerequisite.
- **A pending penalty is read as posted** - prevention: a late filing shows "penalty if filed now: $X (not yet posted)" before commit; recovery: the receipt and journal show the posted amount.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, softened by a due list that is short and honest.
- **During:** tidy focus - matching evidence to work feels like sorting a drawer, not typing forms.
- **After:** the calm of a complete record; a sting when a finding is priced, then the resolve of fixing it.
- **Peak and ending:** the peak is the audit packet coming together with no gaps; the ending is the season summary. Remove the feeling of busywork: every entry must visibly change what an inspector or a penalty would do.

## Juice and feedback moments

- **Coverage ticks up** (level 1): the meter steps and the gap row closes; reduced motion: final value only; sound: none.
- **Gap closes** (level 2): the work-order row and the entry join with a link icon and the cleared count settles; reduced motion: static link; sound: one soft tick, opt-in.
- **Audit packet seals** (level 3): the packet stamp lands and the completeness count settles on the engine number; reduced motion: static stamp; sound: a quiet paper seal, opt-in.

## Open questions

- How much of the log should be visible by default before it becomes a wall of text?
- Should routine work auto-file, leaving the player only the exceptions and the annotations?
- How do we make recordkeeping satisfying without pretending it is the fun part of farming?
- Does the seeded inspection draw belong in the Guided Farm at all, or only in the season summary?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The due list is truthful, and each row has an enabling action and its penalty.
- [ ] Filing an entry shows every work order it would clear before it is committed.
- [ ] Every entry shows whether it was filed by the player, a crew member or automatically.
- [ ] Late filings post a visible penalty with its source.
- [ ] A verification finding names the missing record and its price.
- [ ] The audit packet preview distinguishes complete from missing evidence.
- [ ] The season summary reconciles penalties avoided, audit credits, rework, fees, cash and NAV.
- [ ] No raw tool schema key, engine id or JSON appears as a form label or on the due list; the composer uses named fields and pickers.
- [ ] Coverage, deadline exposure and retained entries sit beside the filing choice, and a machine-filed entry is labelled as such.
- [ ] Filing ends in an in-dialog receipt, and a test names it: filing one entry clears exactly the work orders shown in its match preview.

## Core dependencies (out of scope)

- Operations-log retention, matching and coverage arithmetic are engine rules (`operations-log.ts`).
- Compliance filing deadlines, penalties and MMP sweeps are engine/Night settlement (`compliance.ts`).
- Verification checks, rework pricing and clean-audit credit are engine authority (`verification.ts`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
