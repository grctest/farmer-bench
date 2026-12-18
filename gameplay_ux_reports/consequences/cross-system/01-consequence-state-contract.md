# Consequence state contract - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/01-consequence-state-contract.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the farm already exposes records, a journal with turns/inbox/alerts/deadlines/notices, a chain map with spread text, settlement reconciliation and a year-boundary panel, and the Office "All records" tab is still a real master-detail with linked records and mentions. What I can verify against the prior findings is narrow: the year-boundary panel reconciles opening vs closing cash/debt/NAV (`src/_astro/src/components/game/finance-desk.tsx:1506-1569`) and the action receipt tags a cached replay (`src/_astro/src/components/common/game-ui.tsx:554-557`); everything else in the prior list still stands as written. There is still no single consequence record tying cause, severity, clock, basis, timeline, spread, recovery and settlement together, per-value basis is still confined to desk KPIs and one chain header, and Escape still does not close the Office or Records dialog (`src/_astro/src/components/game/office-dialog.tsx:314-449`, `src/_astro/src/components/game/chain-view.tsx:60`, `src/_astro/src/hooks/use-focus-trap.ts:34-52`).

## Since the last report

- **Partly fixed** - the Office records tab is still a master-detail: a searchable list opens `RecordPage` with live metrics, linked records and mentions (`src/_astro/src/components/game/office-dialog.tsx:848-1077`, detail at `:1034-1046`). The standalone Records dialog is still an id directory with Copy id only (`src/_astro/src/components/game/records-dialog.tsx:17-55,72-167`), so the "directory" half is unchanged.
- **Fixed** - inbox entries still carry `entityRefs` resolved against the live record index and render them as buttons that open the record (`src/_astro/src/components/game/journal-panel.tsx:569-580,667-676`; `src/_elysia/app/src/protocol.ts:3731-3749`). Entries without `entityRefs` fall back to substring text matching (`src/_astro/src/components/game/journal-panel.tsx:670-675`).
- **Fixed** - `AlertRow` still renders the alert id:kind, severity badge, enabling tool, basis and record links in one row (`src/_astro/src/components/common/game-ui.tsx:64-136`), used by the journal and the Office overview (`src/_astro/src/components/game/journal-panel.tsx:760-790`; `src/_astro/src/components/game/office-dialog.tsx:960-994`).
- **Remains** - live metrics still repeat raw camelCase keys from the herd/field/machine context object (`src/_astro/src/game/record-context.ts:58-67`) as a two-column `dl` (`src/_astro/src/components/game/record-page.tsx:80-89`). The context match is first-id-equality over a kind regex, so a shared id across kinds would show another entity's values (`src/_astro/src/game/record-context.ts:42-56`).
- **Remains** - per-value basis is still absent from records, journal rows and field tables. `BasisDisclosureView` still exists in the protocol (`src/_elysia/app/src/protocol.ts:4697-4721`, wired at `:4779`) but no dashboard component reads `context.basis`. The only per-line basis is inside the submitted-action `ToolReceipt` (`src/_astro/src/components/common/game-ui.tsx:364-371,455-465`).
- **Remains** - no consequence timeline exists. The nearest surfaces are the hop list (`src/_astro/src/components/game/chain-view.tsx:135-175`) and the run-level History timeline (`src/_astro/src/components/game/history-desk.tsx:247-305`), neither of which narrates trigger -> effect -> spread -> recovery -> settlement.
- **Remains** - no date/snapshot compare view. History tabs are transcript, prompt budget, timeline, chains, inbox and rollback (`src/_astro/src/components/game/history-desk.tsx:1013-1036`); the `/compare` screen compares two runs, not two record states (`src/_astro/src/islands/CompareScreen.tsx:27-49`).
- **Remains** - no paid recovery. The chain break card is descriptive: stops, keeps-running and residual hop ids, with the quote as `NotPublished` (`src/_astro/src/components/game/chain-view.tsx:242-288`, quote `:254-257`). The complaint break card in History is equally descriptive (`src/_astro/src/components/game/history-desk.tsx:916-932`).
- **Partly fixed** - a replayed action is still "replayed from cache" plus a conflict fingerprint (`src/_astro/src/components/game/outcome-banner.tsx:353-375`), but the action receipt does mark the call "cached replay" (`src/_astro/src/components/common/game-ui.tsx:554-557`; `src/_astro/src/components/game/action-dialog.tsx:1004`) and a render test names it (`src/_astro/tests/action-dialog-interaction.test.tsx:239-295`). There is still no "already settled on day N" line and no link to the original posting; `ALREADY_SETTLED` remains unreferenced (`src/_astro/src/game/language.ts:419`).
- **Partly fixed** - the year-boundary panel still flattens carryover into 40 labelled rows grouped by money/count/state (`src/_astro/src/game/carryover-plan.ts:36,163-187`; `src/_astro/src/components/game/finance-desk.tsx:1481-1503`), but the panel does include an "Opening change" table reconciling closing, opening and delta per cash/debt/NAV (`src/_astro/src/game/carryover-plan.ts:194-213`; `src/_astro/src/components/game/finance-desk.tsx:1506-1569`). Rows are still not grouped under the consequence that carried, and the payload is still untyped (`src/_elysia/app/src/protocol.ts:2813`).
- **Remains** - Escape still does not close the Office or Records dialog. `useFocusTrap` handles Tab only (`src/_astro/src/hooks/use-focus-trap.ts:34-52`), the game-level Escape handler closes only the action dialog, preview and help (`src/_astro/src/islands/GameScreen.tsx:751-761`), and neither dialog has its own handler (`src/_astro/src/components/game/office-dialog.tsx:804-1103`; `src/_astro/src/components/game/records-dialog.tsx:104-170`). The focus-trap test covers Tab and focus return, not Escape (`src/_astro/tests/use-focus-trap.test.tsx:73-95`).
- **Newly found** - the Office record list is silently capped at 300 rows (`src/_astro/src/components/game/office-dialog.tsx:673-680`) while the header states the full record total (`:818-819`); the per-kind counts and "Records by kind" summary are computed from the capped slice (`:681-687,740-743`), so they understate the farm once it has more than 300 records. The standalone dialog at least prints "X of Y" (`src/_astro/src/components/game/records-dialog.tsx:145-147`).
- **Newly found** - record linking is substring-based: `relatedRecords` matches when one id's text contains the other id, and `recordMentions` lowercases and substring-matches (`src/_astro/src/game/office-links.ts:26-30,44-47`). With ids like `F-1` and `F-10` the wrong record can be linked; the links test only uses distinct ids (`src/_astro/tests/office-links.test.ts:6-16`).
- **Newly found** - record chips drop the plain label even when the record publishes one: linked records render `kind: id` (`src/_astro/src/components/game/office-dialog.tsx:517-528`), journal and inbox chips the same (`src/_astro/src/components/game/journal-panel.tsx:207-216,569-580`), and the Office list prints the id before the label (`src/_astro/src/components/game/office-dialog.tsx:592-595`). `RecordPage` shows the raw `record.kind` in a badge (`src/_astro/src/components/game/record-page.tsx:39`) while the list header title-cases the same kind (`src/_astro/src/components/game/office-dialog.tsx:576`).

## What the prompt asks for

- One record per consequence holding cause, source entity, severity, clock, spread links, recovery stamps, residual damage, valuation, settlement and the latest observation on one page.
- Attribution: every effect names the herd, field, lot, machine, order or buyer that caused it and the entities it reached.
- Honesty: each value is a settled engine number, a labelled estimate, or an explicit "not published" - never a UI-invented number.
- Persistence across ticks, phases, lot splits, herd replacement, snapshots and the day-365 rollover.
- Exactly-once: a repeated or replayed action shows "already settled" with the original receipt instead of posting again.
- A paid recovery with its once-only stamp, bounded gain and residual damage; a refusal explained on the same record with its release action.
- A records directory with named facets (entity type, desk, open/closed, severity), defaulted to open records ranked by nearest deadline.
- Record header, consequence timeline, field table with basis, spread panel, recovery card, valuation/refusal card, settlement ticket, year-boundary card, honest unavailable state and a teaching empty state.
- Cross-desk consistency: the same record id shows the same number everywhere, including the AI cockpit.
- Student legibility: plain labels first, technical ids one layer down.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Records directory/inspect | partial | no | no | Master-detail `src/_astro/src/components/game/office-dialog.tsx:848-1077`; standalone id list `src/_astro/src/components/game/records-dialog.tsx:17-55,72-167`; search only, no facets `src/_astro/src/components/game/office-dialog.tsx:904-911` |
| Single consequence record page | partial | no | no | Header, field dump and live metrics only `src/_astro/src/components/game/record-page.tsx:36-93`; no timeline, spread, recovery or settlement sections |
| Cause/source/severity/clock | partial | partial | no | Alerts `src/_astro/src/components/common/game-ui.tsx:64-136`; deadlines `src/_astro/src/components/game/journal-panel.tsx:798-898`; record fields unlabelled and capped `src/_elysia/app/src/sessions/records.ts:167-168,216-232` |
| Per-value basis (settled/estimate/not published) | no | no | no | `BasisChip` only `src/_astro/src/components/game/office-dialog.tsx:314-449,1082-1087` and `src/_astro/src/components/game/chain-view.tsx:60`; `context.basis` unused; receipt lines only `src/_astro/src/components/common/game-ui.tsx:455-465` |
| Consequence timeline | no | no | no | Run transcript only `src/_astro/src/components/game/history-desk.tsx:247-305`; hop list `src/_astro/src/components/game/chain-view.tsx:135-175` |
| Spread links | partial | no | no | Grouped text `src/_astro/src/components/game/chain-view.tsx:292-306`; related chips matched by substring `src/_astro/src/game/office-links.ts:26-30` |
| Recovery card (quote, once-only, residual) | partial | no | no | `src/_astro/src/components/game/chain-view.tsx:242-288`; quote explicitly unpublished `:254-257`; history break card `src/_astro/src/components/game/history-desk.tsx:916-932` |
| Refusal card | partial | partial | no | Sale gate banner `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`; lien block `src/_astro/src/components/game/outcome-banner.tsx:523-546` |
| Settlement reconciliation | partial | no | no | Ticket vs posted `src/_astro/src/components/game/settlement-desk.tsx:578-626`; key-name regexes `src/_astro/src/game/ticket-reconcile.ts:41-66` |
| Year-boundary card | partial | no | no | Grouped rows plus opening-change table `src/_astro/src/components/game/finance-desk.tsx:1467-1572`; grouping by value kind `src/_astro/src/game/carryover-plan.ts:163-187` |
| Already-settled duplicate receipt | partial | partial | no | Dedupe words `src/_astro/src/components/game/outcome-banner.tsx:353-375`; "cached replay" `src/_astro/src/components/common/game-ui.tsx:554-557`; text unused `src/_astro/src/game/language.ts:419` |
| Honest unavailable state | partial | no | no | `NotPublished` `src/_astro/src/components/common/game-ui.tsx:213-226`, used in `src/_astro/src/components/game/chain-view.tsx:198-238`; `RecordPage` has no basis state |
| AI cockpit record trace | no | no | no | Tool name plus message per log line `src/_astro/src/components/ai/log-panel.tsx:92-116`; no record view under `src/_astro/src/components/ai` |
| Teaching empty state | partial | n/a | n/a | "No matching records." `src/_astro/src/components/game/records-dialog.tsx:162-166`; chain empty `src/_astro/src/components/game/chain-view.tsx:68-71` |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The records directory has no named facets. The Office tab offers one search box (`src/_astro/src/components/game/office-dialog.tsx:904-911`); the standalone dialog offers search plus a kind select capped at 400 rows (`src/_astro/src/components/game/records-dialog.tsx:72-104,91`). No severity, desk or open/closed facet, and no default of open records ranked by nearest deadline.
- The Office list's silent 300-row cap (`src/_astro/src/components/game/office-dialog.tsx:673-680`) makes the per-kind headers and overview counts wrong above that threshold (`:681-687,740-743`) while the header quotes the full total (`:818-819`).
- `RecordPage` shows field keys and values verbatim (`src/_astro/src/components/game/record-page.tsx:64-73`); `formatField` only special-cases `*cents` and booleans (`:9-18`). No unit, basis, "since when" or "why it changed" is attached to a field, and the raw kind/id lead the header (`:39-40`).
- Live metrics repeat raw keys from the context object (`src/_astro/src/game/record-context.ts:58-67`) and cap at 20 (`:10`), after matching the first entity whose any value equals the record id (`:49-55`).
- The record projection caps a record at 14 fields and 12 links in natural object order (`src/_elysia/app/src/sessions/records.ts:167-168,216-232`) and the whole index at 800 records (`:15`), so a consequence-bearing key such as `severity`, `dueDay` or `stamp` can be dropped while a descriptive scalar survives.
- Basis is not per value. The one whole-chain chip says "settled" (`src/_astro/src/components/game/chain-view.tsx:60`) while the same panel prints "Not published" for severity, day and stop condition (`:198-238`) - a direct trust contradiction. `BasisDisclosureView` (`src/_elysia/app/src/protocol.ts:4697-4721`) names which ids settle and which are advisory, but no dashboard component reads it.
- No consequence timeline exists; the hop list and run timeline are the nearest, and neither carries recovery or settlement stages.
- No compare view: History has no two-date or two-snapshot field comparison (`src/_astro/src/components/game/history-desk.tsx:1013-1036`); `/compare` aligns two runs by simulation day, not two record states (`src/_astro/src/islands/CompareScreen.tsx:27-49`).
- Spread ids are plain text grouped by kind (`src/_astro/src/components/game/chain-view.tsx:297-303`); clicking one cannot open its downstream record.
- Recovery has no paid verb, quote, once-only stamp or receipt. The break card only lists stopped/continuing/residual ids (`src/_astro/src/components/game/chain-view.tsx:258-281`), and the quote is a `NotPublished` (`:254-257`).
- Alert clearance is not explained on a record: the boundary receipt shows only an alert-count delta (`src/_astro/src/components/game/day-clock.tsx:85-121`), and no record says which field cleared and why.
- The year-boundary card still groups by value type rather than source consequence, and only cash/debt/NAV get a delta (`src/_astro/src/game/carryover-plan.ts:163-187,194-213`); the carryover payload is untyped (`src/_elysia/app/src/protocol.ts:2813`).
- Each desk formats record fields with its own formatter (`src/_astro/src/components/game/perennial-desk.tsx:65-71`, `src/_astro/src/components/game/settlement-desk.tsx:68-74`, `src/_astro/src/components/game/record-page.tsx:9-18`), so the same id can read differently on two desks.
- The AI cockpit shows tool name plus message per log line (`src/_astro/src/components/ai/log-panel.tsx:92-116`) with no record id, basis or rejected code per call.
- Quick action buttons carry disabled reasons only in a `title` attribute (`src/_astro/src/components/game/office-dialog.tsx:1061`; `src/_astro/src/components/game/settlement-desk.tsx:640`), and enabling tool names are still printed raw (`src/_astro/src/components/game/journal-panel.tsx:872-885,958-969`; `src/_astro/src/components/game/animals-desk.tsx:2273-2275`).

## Proposed UX

- **Record sheet:** open a record from a badge, journal line or entity chip into one sheet with header (entity chip, cause sentence, severity, state, first day, last change, basis chip), timeline, field table, spread, recovery, valuation/refusal and settlement ticket. Reuse the existing `EvidenceDrawer` shell, which already carries a sheet, per-row basis, an unavailable section and copyable ids (`src/_astro/src/components/common/evidence-drawer.tsx:25-30,222-300`), and extend it with the consequence sections.
- **Field table:** Label, Value, Unit, Basis chip, Since, "Why it changed"; each row offers the domain read tool that owns the key. Replace the raw `dl` in `src/_astro/src/components/game/record-page.tsx:64-73`.
- **Basis chips:** settled = solid, estimate = dotted outline plus the word, not published = muted with no number, fed from `context.basis` (`src/_elysia/app/src/protocol.ts:4697-4721`) rather than hardcoded literals.
- **Timeline:** seven labelled stages - Trigger, Immediate effect, Delayed degradation, Spread, Recovery, Valuation, Settlement - each with day and source; a stage the engine does not publish says "not reported".
- **Spread panel:** entity chips grouped by pen, field, bin, machine, buyer, each opening the downstream record; link chips keep the record's plain label beside the id.
- **Recovery card:** action, quote, once-only stamp, expected gain and residual warning before confirm; after confirm an in-card receipt with the stamp, gain, residual and "Do another".
- **Duplicate attempt:** "This treatment was already applied on day 128" with a link to the original posting and no second charge, using the existing receipt stage instead of a toast (`src/_astro/src/components/game/action-dialog.tsx:1043-1133`).
- **Directory facets:** entity type, desk, open/closed, severity, default open ranked by nearest deadline, with counts from the engine and an explicit "showing X of Y" when capped.
- **Year-boundary card:** group carried rows under their source consequence (herd, lot, machine, buyer), keep the new opening-change table, and show what carries, expires and is re-issued.

## Data and server needs

- `EntityRecordView` needs typed field rows or a per-field basis (`src/_elysia/app/src/protocol.ts:1148-1161`); today `fields` is a bare scalar map.
- The projection should prioritize consequence keys over arbitrary scalars before the 14-field cap (`src/_elysia/app/src/sessions/records.ts:167-168,216-232`), and the UI should disclose when the 800-record index is truncated (`:15`).
- Publish recovery results with once-only stamp, gain and residual in tool data so the receipt can quote them; `src/_astro/src/game/chain-plan.ts:403-438` computes reachability only.
- Publish the record id on settlement ticket lines so reconciliation names records, not just amounts (`src/_astro/src/components/game/settlement-desk.tsx:578-626`; `src/_astro/src/game/ticket-reconcile.ts:41-66` reads key-name regexes).
- Feed `context.basis` into the record, chain and cockpit views (`src/_elysia/app/src/protocol.ts:4697-4721,4779`).
- Type the year-boundary carryover and keep source consequence ids (`src/_elysia/app/src/protocol.ts:2813`; `src/_astro/src/game/carryover-plan.ts:163-187`).
- Expose a first-day/source stamp on each hop instead of inferring it from either end (`src/_astro/src/game/chain-plan.ts:212-226`).

## Accessibility

- Keyboard path: Office -> All records -> row -> Enter opens the record -> Tab reaches linked records, mentions and quick actions -> Escape closes and returns focus to the row. Tab is trapped (`src/_astro/src/hooks/use-focus-trap.ts:34-52`) and focus is restored on unmount (`:54-57`), but Escape is not handled by either dialog.
- Tables expose row and column headers; severity, hold and basis are icon plus text, never colour alone. `AlertRow` uses a text badge (`src/_astro/src/components/common/game-ui.tsx:86-97`); `BasisChip` is text (`:1161-1169`). The record field table is a `dl`, not a table with headers (`src/_astro/src/components/game/record-page.tsx:64-73`).
- Units (kg, L, bu, days, dollars) with tabular figures: the record field table adds no units; only `*cents` becomes money (`src/_astro/src/components/game/record-page.tsx:9-18`).
- Reduced motion: no consequence timeline exists yet, so this is a design requirement, not a current feature.
- 44 px targets: shared Button sizes are 24-36 px tall (`src/_astro/src/components/ui/button.tsx:22-31`), so no record action meets 44 px.
- 360 px: the record page is a fixed two-column grid (`src/_astro/src/components/game/record-page.tsx:64,80`) with no stacking breakpoint. Axe coverage exists for the start screen, farm screen and action dialog (`src/_astro/e2e/a11y.e2e.ts:13-34`) but not the record sheet; axe status is not verified this pass (no tests were run).

## Player mental model and learnability

- **Prerequisites:** actions have effects, effects can persist, and a record is evidence rather than a warning.
- **Likely misconception:** "If the alert is gone, the damage is gone." The correction: an alert clears only when the underlying field clears, and residual damage stays on the record.
- **First success:** opening one record and following the cause all the way to its receipt.
- **Teaching order:** notice -> record -> recovery -> refusal -> settlement -> year-boundary carryover.
- **Safe practice:** practice mode; records are read-only except for the explicit action buttons.

## Usability risks

- **A notice is mistaken for persisted state** - prevention: label "notice" versus "persisted field"; recovery: open the underlying entity from the record. No such label exists yet.
- **An estimate is read as settled** - prevention: a basis chip on every number; recovery: compare against the settlement ticket. Basis is still KPI-only.
- **A retry is feared to double-charge** - prevention: an already-settled receipt with the original id; recovery: the journal keeps the single posting. Today only a "cached replay" tag exists (`src/_astro/src/components/common/game-ui.tsx:554-557`).
- **Trust risk: two desks show different numbers** - the same id is formatted by `src/_astro/src/components/game/perennial-desk.tsx:65-71`, `src/_astro/src/components/game/settlement-desk.tsx:68-74` and `src/_astro/src/components/game/record-page.tsx:9-18`; prevention: one formatting source plus a reconciliation view showing both sides.
- **A missing value is read as zero** - prevention: "not published" in words with no placeholder number (`src/_astro/src/components/common/game-ui.tsx:213-226`); recovery: offer the domain read tool in the same row. Record fields have no basis yet.
- **A disabled action has an invisible reason** - Office and Settlement quick actions put the reason in `title` only (`src/_astro/src/components/game/office-dialog.tsx:1061`; `src/_astro/src/components/game/settlement-desk.tsx:640`); prevention: write it under the button; recovery: link to the enabling action.
- **The record traps focus on mobile** - prevention: a closable sheet with Escape and focus return; today Escape is not wired and the field grid does not stack (`src/_astro/src/hooks/use-focus-trap.ts:34-52`; `src/_astro/src/components/game/record-page.tsx:64`).

## Emotional experience and pacing

- **Before:** mild suspicion - will the game actually remember this?
- **During:** focus while tracing one chain from cause to consequence.
- **After:** trust when the receipt matches what was promised. The action receipt now gives a small after-beat (`src/_astro/src/components/game/action-dialog.tsx:1043-1133`), but the record view does not.
- **Peak and ending:** the peak is a carried record that explains a year-boundary price; the ending is a clean reconciliation. The flat field dump still gives no peak - the record reads as a debug screen, not a story.

## Juice and feedback moments

- **Record stamps in** (level 2): the header settles from "pending" to "active" with the day; reduced motion: static header; sound: one soft stamp, opt-in.
- **Timeline trace** (level 1): one segment advances as the player selects it; reduced motion: instant highlight; sound: none.
- **Receipt reconciles** (level 2): lines align and the delta reads zero (`src/_astro/src/components/game/settlement-desk.tsx:594-612`); reduced motion: final numbers; sound: one quiet click, opt-in.
- **Year-boundary carry** (level 3, milestone): the carryover card counts the carried records and the NAV effect once, beside the opening-change table; reduced motion: final card; sound: a low seasonal chime, opt-in.

## Open questions

- Should a record be per entity or per event when one event touches several entities?
- How much internal field detail is useful before the record becomes a debug screen?
- What default sort helps a student most: severity, recency or nearest deadline?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - Record fields are still raw camelCase keys (`src/_astro/src/components/game/record-page.tsx:64-73`) and enabling tools print raw (`src/_astro/src/components/game/journal-panel.tsx:872-885`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - The action dialog has a preview and an in-dialog receipt (`src/_astro/src/components/game/action-dialog.tsx:1043-1133`); record-level actions do not exist.
- [ ] The result is visible in the journal/inbox and inspectable. - Inbox and journal link records (`src/_astro/src/components/game/journal-panel.tsx:207-216,569-580`).
- [ ] Every record names its cause, severity, affected ids, clock and basis. - `RecordPage` names none of these (`src/_astro/src/components/game/record-page.tsx:36-93`).
- [ ] Persisted state, notices and advisory projections are visually distinct. - No per-value basis; `context.basis` unused (`src/_elysia/app/src/protocol.ts:4697-4721`).
- [ ] A retried action shows an "already settled" receipt and never posts twice. - Only the "cached replay" tag (`src/_astro/src/components/common/game-ui.tsx:554-557`); no original receipt.
- [ ] A record survives the year boundary and shows exactly what carried. - Carryover is flattened by value kind (`src/_astro/src/game/carryover-plan.ts:163-187`), with a cash/debt/NAV delta only.
- [ ] No field displays a UI-invented number; unavailable values are stated honestly. - `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:213-226`), but record fields have no basis.
- [ ] The same record id and value appear on every desk and in the cockpit. - Per-desk formatters differ; the cockpit shows tool names only (`src/_astro/src/components/ai/log-panel.tsx:92-116`).
- [ ] Recovery shows its cost, once-only stamp and residual damage. - The break card has residual ids only (`src/_astro/src/components/game/chain-view.tsx:242-288`).
- [ ] No raw tool name, JSON or id appears as a label; ids appear only in a title or disclosure. - Raw enabling tool on herd care (`src/_astro/src/components/game/animals-desk.tsx:2273-2275`) and journal rows (`src/_astro/src/components/game/journal-panel.tsx:872-885`); ids lead record rows (`src/_astro/src/components/game/office-dialog.tsx:592-595`).
- [ ] Every number carries a unit and a basis chip; a count-up ends on the settled value. - Basis only on KPI headers (`src/_astro/src/components/game/office-dialog.tsx:314-449`).
- [ ] The recovery or retry ends in an in-dialog receipt, and a duplicate shows the original receipt without a second post. - The action receipt exists (`src/_astro/src/components/game/action-dialog.tsx:1043-1133`) but has no original-receipt link.
- [ ] A disabled action states its reason in text, and a missing value is stated rather than shown as zero. - Reasons are `title` attributes (`src/_astro/src/components/game/office-dialog.tsx:1061`).
- [ ] The record is keyboard-complete and readable at 360 px with no horizontal overflow; axe reports no serious or critical violations with the record open. - Escape is not wired; 44 px targets fail; the field grid does not stack; axe is not run on the record sheet and was not verified this pass.
- [ ] A test names the behaviour: retry posts once, and basis changes when a value settles. - No such test; a cached-replay render test exists (`src/_astro/tests/action-dialog-interaction.test.tsx:239-295`). No test was run in this pass.

## Core dependencies (out of scope)

- The persisted fields, stamps and writers behind each record are engine state; the UI reads and displays them.
- Settlement, NAV and idempotency keys are engine truth; the UI reconciles but never recomputes.
- Grades, holds, withdrawal windows and buyer refusal codes come from the engine and catalog.
- Evidence classes and run identity are audit metadata; the player UI shows basis (settled, estimate, not published) instead.
