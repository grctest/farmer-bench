# Records-and-logbook farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/38-records-logbook-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported as a gameplay experience; supported only as raw evidence access.** What exists is a Records dialog that lists entities by kind and id with a search box and a "Copy id" button (`src/_astro/src/components/game/records-dialog.tsx:63-100`), opened from the Game screen (`src/_astro/src/islands/GameScreen.tsx:837-840`, `1244-1247`), plus a verification module with pass/fail/pending statuses, rework hours and check kinds (`src/_astro/src/game/verification-panel.ts:5-149`, `212-248`), a chain-audit action (`src/_astro/src/game/action-catalog.ts:1147`) and coverage concepts elsewhere in the tree (`src/_astro/src/components/game/coverage-receipt.tsx:39-73`; `src/_astro/src/components/game/integrity-desk.tsx:322-406`). None of that is the prompt's fantasy: there is no coverage meter by record category, no due list with countdowns, no log composer with actor/action/target and a live "this will clear" preview, no gap card, no audit-packet preview, and no filing receipt. This is the weakest-covered prompt in the batch.

## What the prompt asks for

- A Records desk with coverage meter, Due list, Log composer, Audit packet preview and filing calendar, plus suggestion cards ("3 field work orders have no log entry").
- Know what is due: coverage by category, retained entries, completed work without records, filing deadlines and enabling tools.
- File an entry with actor, action, target, note, real identity and date; close gaps by matching completed recordable work orders to entries.
- File NMP/MMP reports on the current clock with lateness penalties visible; pass verification against persisted evidence with priced findings.
- Record chain audits, close program documents, compile an inspector-readable packet and reconcile the season.
- Pickers with context; short bounded note, bounded filing year, check kind with a one-line explanation of the evidence it consumes.
- In-dialog receipt with entry date/source, work orders cleared, coverage delta and any fee, plus "File another".
- Keyboard due row → composer → save with inline errors and preserved autosaved draft; sortable tables with text status; 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form or a flat fact; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Records desk with coverage meter / due list / composer | no | no | no | Records is a dialog `src/_astro/src/components/game/records-dialog.tsx:63-100`; opened `src/_astro/src/islands/GameScreen.tsx:837-840`. |
| Record list with search / filter | yes | yes | no | Kind filter, search and virtual list `src/_astro/src/components/game/records-dialog.tsx:82-100`. |
| Coverage by category with largest gap | no | no | no | No record-coverage module; `integrity-desk.tsx:322-406` is *tool/enterprise* coverage, a different concept. |
| Due list with countdown / penalty | no | partial | no | Finance calendar has deadline markers `src/_astro/src/game/finance-plan.ts:744`; no records due list. |
| Log composer (actor, action, target, note) | no | partial | no | No composer component; no `file_entry` action in `src/_astro/src/game/action-catalog.ts`. |
| Match preview: work orders an entry clears | no | no | no | No matching surface; record-context only reads live values `src/_astro/src/game/record-context.ts:43`. |
| Verification checks with findings and rework | partial | partial | no | `verificationRows`, pass/issue/pending `src/_astro/src/game/verification-panel.ts:100-149`; "gate readiness not published here" `232`. |
| Chain audit evidence | partial | partial | no | `record_chain_audit` `src/_astro/src/game/action-catalog.ts:1147`; chain view `src/_astro/src/components/game/chain-view.tsx`. |
| Filing reports (NMP/MMP) with late penalty | partial | partial | no | `file_report` used in `src/_astro/src/components/game/manure-desk.tsx:743`; no records filing calendar. |
| Source chip (you / automatic) per entry | no | no | no | Record rows show kind and id only `src/_astro/src/components/game/records-dialog.tsx:26-52`. |
| Audit packet preview with completeness count | no | no | no | No packet component; evidence drawer is generic `src/_astro/src/components/common/evidence-drawer.tsx`. |
| In-dialog filing receipt with "File another" | no | no | no | No filing composer exists; shared receipt is for actions `src/_astro/src/components/game/action-dialog.tsx:492-506`. |
| Season reconciliation (penalties, credits, rework) | no | no | no | Generic recap `src/_astro/src/components/game/season-recap.tsx`. |
| AI view of entries/checks/codes | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / sortable tables / 360 px / reduced motion | partial | partial | n/a | Focus trap and virtual rows `records-dialog.tsx:72-100`; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **Records is a raw list, not a desk.** The dialog shows kind, id, label and detail with "Copy id" (`records-dialog.tsx:26-52`); ids are in `font-mono` (`36`), directly contrary to the "no raw engine id on a player surface" criterion.
- **No coverage meter or due list.** Nothing computes "recorded vs due by category" or names the largest gap; the closest coverage code is about work-order map runs (`coverage-receipt.tsx:39-73`) and tool coverage (`integrity-desk.tsx:322-406`).
- **No composer or match preview.** There is no actor/action/target/note form and no "this will clear" list; `record-context.ts:43` only attaches live observation values to an existing record.
- **No gap card linking work orders to entries.** Verification findings are pass/issue/pending (`verification-panel.ts:100-149`) but are not tied to completed recordable work orders.
- **Verification is deliberately incomplete.** The module says gate readiness is "not published here" and that `verify_field` checks gates when it runs (`verification-panel.ts:232`) — honest, but it means the player cannot preview what a check will find.
- **No source labelling.** An entry cannot be seen as "you" versus "automatic", so the machine-vs-human misconception has no correction surface.
- **No audit packet or season reconciliation.**

## Proposed UX

Reuse the Records dialog as the *evidence drawer* and build the desk inside the existing Farm Office shell; no new desk tab beyond "Records".

- **Records desk first screen:** a coverage meter with a numeric percentage and category breakdown (field work, hauling, treatments, filings); an unpublished category reads "not counted yet", never a full bar. Beside it, a due list: one row per obligation with due date, countdown, enabling action and penalty if missed.
- **Log composer:** entity pickers for actor and target with context, a short bounded action, an optional short note with length shown, and a live "this will clear" list of matched work orders before commit. Filing year is a bounded select; check kind is a select with a one-line explanation of the evidence it consumes. Autosave a draft; validate on blur and submit; move focus to the first invalid field.
- **Gap card:** a completed work order with no matching entry, offering file / link existing / explain not recordable; the match preview lists every order an entry would clear so one entry cannot silently clear several.
- **Verification findings:** each names the missing record, the evidence checked and the rework price; the "not published here" honesty stays but the finding now links to the gap (`verification-panel.ts:232`).
- **Source chip:** every entry reads "you" or "automatic", reusing the evidence drawer pattern.
- **Audit packet preview:** sections an inspector would read with a completeness count and a source chip per entry; missing evidence is visibly priced or given a rework path.
- **Filing calendar and receipt:** reuse `CalendarStrip` (as in `finance-desk.tsx:1775-1782`) for NMP/MMP deadlines; filing ends in the shared receipt (`action-dialog.tsx:492-506`, `1129`) with "File another".
- **Season summary:** avoided penalties, audit credits, rework, fees, cash and NAV.
- **Mode fit:** Guided Farm at juice 2 (packet seals at 3); Manual at level 1 with exact tables; AI cockpit at 0–1 with entries filed, checks run and rejection codes.

## Data and server needs

- Publish coverage by category, retained entries, completed-but-unlogged work orders, deadlines and penalties; keep "not counted" distinct from zero.
- Publish match previews (which work orders an entry would clear) and source (you/automatic) per entry.
- Publish filing obligations on the current clock, verification findings with rework price and audit-packet completeness.
- Keep short, copyable ids in a disclosure, not as the row's primary label.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects seeds; actor, action, target and dates are safe to display and read by an inspector.

## Accessibility

Tables sortable by keyboard with a text status column, not colour dots. Dates spelled out; money tabular with units. The composer autosaves a draft and announces validation errors inline, moving focus to the first invalid field; Escape closes while keeping the draft. Long entries collapse to a summary with the note one layer down. Reduced motion removes list animations; nothing is conveyed by motion alone (`global.css:216`). At 360 px coverage meter, due list and composer stack in one column with no overflow; due-row actions and pickers are 44 px targets; axe-clean on the composer and audit preview; the coverage percentage is text with its category breakdown and source chips say "you" or "automatic" in words.

## Player mental model and learnability

- **Prerequisites:** records are evidence, not a diary; an inspector checks what is written down.
- **Likely misconception:** one entry for a busy day covers everything, or the log is optional. The gap card must show a completed job with no evidence and its consequence.
- **First success:** closing a gap and watching coverage rise.
- **Teaching order:** read due list → file one entry → match a work order → file a report → pass a check.
- **Safe practice:** practice mode; entries can be annotated; no filing irreversible without a preview.

## Usability risks

- **One entry silently clears several work orders** - prevention: match preview lists every order; recovery: split or annotate.
- **Machine record mistaken for human** - prevention: source chip on every entry; recovery: file the human evidence the check wants.
- **Deadline missed silently** - prevention: calendar and countdown; recovery: file late and see the penalty.
- **Verification finding looks arbitrary** - prevention: name the missing record and rework price; recovery: gap card.
- **Coverage assumed 100% because the meter is colourful** - prevention: numeric percentage and category breakdown; recovery: open the category.
- **Missing category reads fully covered** - prevention: "not counted yet" per category; recovery: due list names obligations.
- **Disabled file action hides its reason** - prevention: "needs a filed NMP for this year" under the button; recovery: calendar links the prerequisite.
- **Pending penalty read as posted** - prevention: "not yet posted" before commit; recovery: receipt and journal show the posted amount.

## Emotional experience and pacing

- **Before:** mild dread of paperwork.
- **During:** tidy focus — the satisfaction of matching evidence to work.
- **After:** calm of a complete drawer; a sting when a finding is priced.
- **Peak and ending:** the audit packet coming together with no gaps is the peak; the season summary is the ending. Remove busywork: every entry must visibly change what an inspector or penalty would do.

## Juice and feedback moments

- **Coverage ticks up** (level 1): meter steps, gap row closes; reduced motion: final value; sound: none.
- **Gap closes** (level 2): work-order row and entry join with a link icon; reduced motion: static link; sound: soft tick, opt-in.
- **Audit packet seals** (level 3): preview stamps "complete", count settles; reduced motion: static stamp; sound: quiet paper seal, opt-in.

## Open questions

- How much of the log should be visible by default before it becomes a wall of text, given the current dialog caps at 400 rows (`records-dialog.tsx:91`)?
- Should routine work auto-file, leaving the player only exceptions — and how would that source chip read?
- How do we make recordkeeping satisfying without pretending it is the fun part of farming?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] The due list is truthful and each row has an enabling action.
- [ ] Filing an entry shows every work order it would clear before commit.
- [ ] Every entry shows whether filed by player or automatically.
- [ ] Late filings post a visible penalty with its source.
- [ ] A verification finding names the missing record and its price.
- [ ] The audit packet distinguishes complete from missing evidence.
- [ ] No raw tool schema key, engine id or JSON as a field label or on the due list.
- [ ] Composer fields are bounded and labelled, optional fields marked, defaults defensible.
- [ ] Coverage, deadline exposure and retained entries sit beside the filing choice.
- [ ] Filing ends in an in-dialog receipt; a test names it: one entry clears exactly the work orders shown in its match preview.

## Core dependencies (out of scope)

- Operations-log retention, matching and coverage arithmetic are engine rules.
- Compliance filing deadlines, penalties and MMP sweeps are engine/Night settlement.
- Verification checks, rework pricing and clean-audit credit are engine authority.
- Values the engine does not publish keep an honest unavailable state instead of a UI estimate.
