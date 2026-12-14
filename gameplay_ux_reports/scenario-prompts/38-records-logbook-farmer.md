# Records and logbook - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/38-records-logbook-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already keeps an operations log, computes coverage, due records, auto-logged work orders and priced rework, but the Guided Farm exposes only a generic id browser, program/audit fragments and a browser-local journal; there is no Records desk with a coverage meter, due list, gap cards, log composer, verification findings or audit packet preview.

## What the prompt asks for

- Know what is due: coverage by category, retained entries, completed work without records, filing deadlines and enabling tools before an audit samples them.
- File honestly: one entry with an actor, an action, a target and a note, carrying a real identity and date.
- Close gaps: match completed recordable work orders to entries, using automatic logging where it exists and manual filing where it does not.
- File the reports: NMP and MMP obligations on the current clock, with lateness penalties visible.
- Pass verification: checks consume persisted evidence, missing records are priced, and clean-audit credit reaches a real result.
- Close documents and programs: required documents, deadlines and rejection recovery.
- Reconcile the season: avoided penalties, audit credits, rework, filing fees, cash and NAV.
- Screens: Records desk with coverage meter, Due list, Log composer, Gap card, Verification findings, Audit packet preview, filing calendar and empty state.
- Feedback: what an entry counts for and which orders it clears before commit; coverage delta, closed due row, journal line and cash effect after.
- Never hide that one entry can match several orders, that an entry was machine-filed, or that a penalty was posted.
- Accessibility: keyboard-sortable tables with a text status column, spelled-out dates, tabular money, draft autosave, inline errors, collapsible long entries and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Records desk with a coverage meter | no | no | no | `records-dialog.tsx:42-45` is an id list; `operationsLogCoverage` (`operations-log.ts:292`) is only returned by `get_records_status` (`records.ts:57`) |
| Due list with date, countdown, enabling action, penalty | partial | partial | no | `operationsLogAlerts` feeds `context.alerts` (`observe-views.ts:4396`); the journal Alerts tab prints them (`journal-panel.tsx:124-125`); no per-row action or penalty |
| Log composer with actor, action, target, note | no | partial | no | `file_log_entry` (`records.ts:24-52`) is a generic schema form; there is no catalog action for it (`action-catalog.ts`) |
| "This entry will clear" match preview | no | partial | no | `loggedWorkOrderIdsFor` and `fileOperationsLog` (`operations-log.ts:175`, `:199`); `PreviewResult.details` is generic |
| Gap card for completed work without an entry | partial | no | partial | `recordsDue` (`operations-log.ts:287`) and `autoLoggedEntries` (`:120`) are not projected; only plain alert text reaches the desk |
| Verification findings with rework price | partial | partial | partial | `missingRecordCostCents` (`operations-log.ts:49`), `verify_field` (`scheduler.ts:603`), `get_verification_status` (`records.ts:82`); Integrity quick actions (`integrity-desk.tsx:235-242`) |
| NMP/MMP report filing with penalty | partial | partial | no | `file_report` (`compliance.ts:482`), `get_nmp_status` (`:698`), `get_mmp_status` (`:778`); no filing calendar in the UI |
| Source chip: player, machine or crew | no | no | no | `EntityRecordView` has kind, id, label, detail, fields, links only (`protocol.ts:636-644`) |
| Audit packet preview | partial | partial | partial | `compile_audit_packet` (`labor.ts:1879-1955`); `certificationAudit` sections in `programs-desk.tsx:266-365` |
| Season reconciliation for records | partial | no | no | Per-record `NavDeltaSection` (`programs-desk.tsx:367-417`); no records season summary |
| Result visible in journal/inbox and inspectable | partial | partial | partial | Local journal only (`language.ts:117-152`); `InboxEntryView` (`protocol.ts:1179-1189`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- There is no Records desk. `office-dialog.tsx:53-189` has Programs, Certification, Integrity, History and All records tabs, but no logbook or compliance desk; the top-bar Records button opens `RecordsDialog` (`GameScreen.tsx:782-789`).
- `RecordsDialog` is a copy-id picker for forms, not evidence: "Every id the farm knows about, for forms that ask for one" (`records-dialog.tsx:43-45`), fed by the 800-record walker (`sessions/records.ts:12`).
- The player journal is browser-local (`language.ts:80-82`, `:117-152`, capped at 100 entries `:78`), while the inspector's operations log is server state (`operations-log.ts:14`, `MAX_OPERATIONS_LOG_ENTRIES = 120`); nothing reconciles the two, so "I saw it in my journal" is not evidence.
- No coverage meter, due list, gap card, match preview, verification findings panel, filing calendar or audit packet preview component exists in `src/_astro`.
- `get_records_status` and `get_verification_status` are Manual-only tools; no Guided action opens them, and the alert text they feed has no link back to the record or work order.
- No provenance on entries, so an auto-logged work order and a player-filed note look identical in every list.
- `buildSuggestions` (`suggestions.ts:97-340`) never suggests a filing pass, a gap match or a verification.
- `HistoryDesk` is benchmark run history (transcript, timeline, inbox) (`history-desk.tsx:17-23`, `:228-253`), not a farm logbook, and the Timeline tab shows engine day logs rather than filed entries.

## Proposed UX

- **Records desk (new Office tab, "Records")**: header with a coverage ring showing the numeric percentage and the largest gap category, a retained-entries count and the next filing deadline; below it the Due list, Gap cards, Verification, Filing calendar and Audit packet, with the raw id picker kept behind "Find an id".
- **Coverage meter**: category bars for field work, hauling, treatments and filings, each "recorded / due" with a number; clicking a category filters the due list. The meter is never color-only: the percentage and the counts are the primary encoding.
- **Due list**: one row per obligation - kind, due day and countdown, penalty if missed, enabling action button, and a status chip (open, overdue, filed, not recordable). Sorted overdue first, then due soon.
- **Log composer**: actor picker (me, a named crew member, a machine/auto logger), action (recent actions plus search), target entity picker from records, note, and a date stamp. A live "This entry will clear" list shows every work order it matches, and a source chip states who is filing.
- **Gap card**: a completed work order with no entry, offering File an entry, Link an existing entry, or Not recordable with a reason. A duplicate warning shows the existing entry and allows an annotation instead of a second filing.
- **Verification panel**: run a check for a field, then list each finding with the missing record, evidence checked and rework price; the rework button opens its action.
- **Filing calendar**: NMP and MMP rows with due day, status, fee or late penalty and a File button that opens the report form.
- **Audit packet preview**: sections an inspector would read, a complete/missing count per section, a source chip per entry and a "seal packet" action that never claims completeness it cannot prove.
- **Primary flow**: open Records -> read the due list -> file one entry -> watch the match list clear two orders -> coverage ticks up -> run a verification -> price and fix one finding -> file a report -> preview and seal the packet -> read the season summary.

## Data and server needs

- Add a typed `RecordsDeskView` to `protocol.ts` and `DeskViews` (`protocol.ts:931-962`): coveragePct, categories (recorded, due), due rows (id, kind, dueDay, daysLeft, penaltyCents, enablingTool, workOrderId), retained entries, verification findings (checkKind, missingRecordId, evidence, reworkCents), packet sections and filing rows.
- Project `operationsLogCoverage`, `recordsDue`, `autoLoggedEntries` and `loggedWorkOrderIdsFor` from `operations-log.ts` into `buildTurnContext` (`sessions/observation.ts:1067-1223`).
- Add provenance to `EntityRecordView` or a parallel map sourced from `autoLoggedEntries` and `loggedActionsFor` (`operations-log.ts:120`, `:168`).
- Expose `verificationFieldsFor` and `cleanAuditCreditCents` (`verification.ts:239`; `records.ts:8`) as a typed slice instead of only tool output.
- Return `compile_audit_packet` data (`labor.ts:1879-1955`) as a structured packet summary the preview can read, not only a journal line.
- Extend `PreviewResult.details` for `file_log_entry` with cleared work order ids and coverage before/after.
- Add catalog actions for file-log-entry, verify-field, file-report and get-records-status so the Guided Farm can reach them (`action-catalog.ts`).

## Accessibility

- The due list is a real table with a caption, scope headers and a text status column; column sorting is keyboard-operable, not color dots.
- The composer labels every control, validates inline with `aria-live="polite"` and autosaves a draft, so a rejected filing never loses the note.
- Coverage is stated as a number and a category list; the ring is decorative and `aria-hidden`.
- Dates are spelled out ("day 88", "in 3 days"), money uses tabular figures with units, and penalties say their source.
- Long entries collapse to a one-line summary with the full note one layer down.
- Reduced motion removes the coverage step and list rise; the final value appears immediately (`global.css:216-219`).
- Focus is trapped in the composer and packet dialogs and restored to the row that opened them (`use-focus-trap`).

## Player mental model and learnability

- **Prerequisites:** the student knows a record is evidence, not a diary, and that an inspector checks what is written down rather than what happened.
- **Likely misconception:** one entry for a busy day covers everything, and machine logging is the same as a personal record. The gap card must show a completed job with no evidence, its consequence, and who filed what.
- **First success:** closing one gap and watching coverage rise while the due row disappears.
- **Teaching order:** read the due list -> file one entry -> match a work order -> file a report -> pass a check -> seal a packet.
- **Safe practice:** practice mode with a short log; entries can be annotated, and no filing is irreversible without a preview.

## Usability risks

- **One entry silently clears several work orders** - prevention: the match preview lists every order before filing; recovery: split or annotate the record.
- **A machine record is mistaken for a human one** - prevention: a source chip on every entry; recovery: file the human evidence the check wants.
- **A deadline is missed silently** - prevention: the calendar and countdown; recovery: file late and see the penalty with its source.
- **A verification finding looks arbitrary** - prevention: each finding names the missing record, the evidence checked and the rework price; recovery: the gap card.
- **Trust risk: coverage is assumed complete because the meter is full of color** - prevention: the numeric percentage and category breakdown; recovery: open the category and read the rows.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, softened by a due list that is short and honest.
- **During:** tidy focus - matching evidence to work feels like sorting a drawer, not typing forms.
- **After:** the calm of a complete record; a sting when a finding is priced, followed by the resolve of fixing it.
- **Peak and ending:** the peak is the audit packet coming together with no gaps; the ending is the season summary. Remove the feeling of busywork: every entry must visibly change what an inspector or a penalty would do.

## Juice and feedback moments

- **Coverage ticks up** (level 1): the meter steps and the gap row closes; reduced motion: final value only; sound: none.
- **Gap closes** (level 2): the work-order row and the entry join with a link icon, and the cleared count settles; reduced motion: static link; sound: one soft tick, opt-in.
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

## Core dependencies (out of scope)

- Operations-log retention, matching and coverage arithmetic are engine rules (`operations-log.ts`).
- Compliance filing deadlines, penalties and MMP sweeps are engine/Night settlement (`compliance.ts`, `observe-alerts.ts`).
- Verification checks, rework pricing and clean-audit credit are engine authority (`verification.ts`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - There is no Records desk. `office-dialog.tsx:53-189` has Programs, Certification, Integrity, History and All records tabs, but no logbook or compliance desk; the top-bar Records button opens `RecordsDialog` (`GameScreen.tsx:782-789`).
  - `RecordsDialog` is a copy-id picker for forms, not evidence: "Every id the farm knows about, for forms that ask for one" (`records-dialog.tsx:43-45`), fed by the 800-record walker (`sessions/records.ts:12`).
  - The player journal is browser-local (`language.ts:80-82`, `:117-152`, capped at 100 entries `:78`), while the inspector's operations log is server state (`operations-log.ts:14`, `MAX_OPERATIONS_LOG_ENTRIES = 120`); nothing reconciles the two, so "I saw it in my journal" is not evidence.
  - No coverage meter, due list, gap card, match preview, verification findings panel, filing calendar or audit packet preview component exists in `src/_astro`.
  - `get_records_status` and `get_verification_status` are Manual-only tools; no Guided action opens them, and the alert text they feed has no link back to the record or work order.
  - No provenance on entries, so an auto-logged work order and a player-filed note look identical in every list.
  - `buildSuggestions` (`suggestions.ts:97-340`) never suggests a filing pass, a gap match or a verification.
  - `HistoryDesk` is benchmark run history (transcript, timeline, inbox) (`history-desk.tsx:17-23`, `:228-253`), not a farm logbook, and the Timeline tab shows engine day logs rather than filed entries. - likely addressed - verify
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
