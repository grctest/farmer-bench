# Agent-memory archival recall - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/17-agent-memory-archival-recall-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Static analysis only; no Playwright run.

## Verdict

Partially supported. The Info desk's Notebook tab already shows per-section counts and stamps, a bounded archive page with value, reason and stamp, a counted overflow banner, reason filters, copy-visible, a restore confirm with a pending line, and a scratchpad card that explains the day-boundary clear and links its snapshot. But the archive beyond the first page cannot actually be read in the UI, the scratchpad edit and snapshot restore cannot dispatch, there is no compare view, no page-size control, no save receipt, no "memory changed" journal line, dropped entries have no marker or day, and raw entry ids lead the rows. The trust story the prompt cares about - "nothing silently missing" - is not yet true.

## What the prompt asks for

- Every overwritten memory entry paged back with its reason and stamp; structured and legacy patch forms kept separate; identical rewrites that do not churn the archive.
- Overflow surfaced with a count when the archive is full, the oldest entries dropped visibly.
- A scratchpad that clears at the day boundary only, with a stamped snapshot kept before it goes.
- Sections, entries and the archive that survive a save and restore, honestly reported.
- No silent success on a lost entry; the UI says when it cannot know.
- A notebook card with per-section entry counts and latest stamps, and a section picker by plain name, never a raw section key.
- An archive browser with a section tree, a paged entry list, and value/reason/stamp per entry.
- A version-compare view (old versus current, changed words highlighted), a restore preview plus receipt, and a bounded page-size control that states which entries of how many are shown.
- Export of the visible entries and filters by overwrite, clear or promotion.
- An empty state and an unavailable state that still shows the notebook when the archive cannot be read.
- Overflow as a word plus an icon (never colour alone), keyboard paths, 360 px layouts, 44 px page controls and a page control named "page 2 of 7".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Page back overwritten entries with reason and stamp | partial | partial | no | Page 1 rows show value, reason and stamp (`memory-notebook.tsx:303-341`), but only the oldest 20 load (`memory-desk.ts:17,70`) and the paging/read path returns `data.items`, which the receipt projection discards (`registry/memory.ts:399-410`; `manager.ts:337-351`; `outcome-banner.tsx:218-227`) |
| Clean patch forms; no archive churn on an identical rewrite | partial | no | no | Engine rejects mixed forms (`memory.ts:377-411`) and archives only changed values (`memory.ts:558-566,605-616`); the notebook's only write path is a hidden prefill (`memory-notebook.tsx:45-59,348-396`); the published `update_memory` schema has no patch/section/value/scratchpad (`docs/reference/tools/memory.json:74-90`) |
| Overflow surfaced with a count | partial | partial | no | `role=status` banner with ⚠, word and count (`memory-notebook.tsx:225-236`) fed by a cumulative number (`memory-desk.ts:119`); no day, no per-entry marker; the page's `overflowCount` is a primitive in the tool receipt (`memory.ts:756-762`) |
| Scratchpad clears at the day boundary with a stamped copy | yes | no | no | Card states the rule and links the snapshot (`memory-notebook.tsx:439-459`); `clearScratchpad` snapshots before clearing (`memory.ts:646-673`) at the day close (`phase-advance.ts:42-63,126-132`); the card's edit/restore action is broken (finding C2) and the tool form has no scratchpad field (`docs/reference/tools/memory.json:74-90`) |
| Survives save and restore, honestly reported | partial | no | no | Memory rides in `state_json` and `memory_snapshot` per snapshot (`snapshot-storage.ts:102,297-327`), but the save receipt is explicitly "not published" (`memory-notebook.tsx:428-432`) |
| No silent success on a lost entry | partial | partial | no | Overflow is stated honestly (`memory-notebook.tsx:231-235`), but a section-filtered page can skip entries silently (`:402-421`) and a write receipt keeps only primitives (`manager.ts:1016-1050`) |
| Compare two versions side by side | no | no | no | No compare view; the desk carries archived values only, never current entry values (`protocol.ts:2032-2042`; `memory-notebook.tsx:303-400`) |
| Filter by reason | yes | no | no | All/Overwritten/Deleted buttons narrow the loaded page (`memory-notebook.tsx:272-284`) |
| Export the archive | partial | no | no | "Copy visible" copies the filtered page as text (`memory-notebook.tsx:115-120,285-295`); a clipboard failure is silent (`:61-67`) |
| Section picker with counts and latest stamps, no raw key | partial | no | no | Title-cased section names, counts, archived count and latest stamp (`memory-notebook.tsx:151-176`), but entry buttons are raw ids (`:178-209`) |
| Page size with "which of how many" | partial | partial | no | States "oldest 20 of N retained entries" (`memory-notebook.tsx:243-247`); no control, page fixed at 20 (`memory-desk.ts:17,70`); the tool form has a `limit` field (`docs/reference/tools/memory.json:22-26`) that does not change the browser |
| Unavailable state keeps the notebook visible | no | no | no | Only an all-or-nothing message (`memory-notebook.tsx:87-101`), and it is unreachable because the desk always publishes a memory view (`observation.ts:3797`; `memory-desk.ts:61-128`); `PlayScreen` and the cockpit render no memory state at all |
| Restore preview and receipt | partial | partial | no | Pending line names the stamp and target (`memory-notebook.tsx:387-396`) but no current value; receipt is generic (`action-dialog.tsx:1043-1134`); dry run shows changed sections and a hash, not the value (`:506-560`) |
| Cockpit memory calls, page size and overflow count | no | no | no | No memory surface in `AIScreen` or `RunDetail`; `RunDetail`'s "archive" is the evidence archive manifest (`RunDetail.tsx:816-848`), and memory is excluded from entity records (`records.ts:20-33`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

Resolved since the last run: none that I can verify. Every previously raised issue in this report's scope still reproduces in today's code: no compare view (`memory-notebook.tsx:303-400`), the fixed 20-entry page (`memory-desk.ts:17,70`), the not-published save receipt (`memory-notebook.tsx:428-432`), no memory journal line (`GameScreen.tsx:527-555`), no dropped-entry marker (`memory-notebook.tsx:225-236`), raw entry ids (`memory-notebook.tsx:198,318`), no patch field in the memory form (`docs/reference/tools/memory.json:74-90`), the notebook still living in the Info desk (`info-desk.tsx:1226-1239`), no cockpit memory row (`RunDetail.tsx:816-848`), and no glossary terms for patch/archive/scratchpad (`glossary.ts:20`). The only newer engine capability I found - a `recall` action on `get_memory` (`registry/memory.ts:370-389`) - has no UI at all.

- **[Critical] Older archive pages and entry reads carry no readable content.** `get_memory` returns a page as `data.items` (`registry/memory.ts:399-410`), but the receipt keeps only primitive top-level fields (`manager.ts:1016-1050,337-351`) and renders those as rows (`outcome-banner.tsx:218-227`). A page of archived entries therefore shows at most `nextCursor`/`overflowCount`, never the values; the journal line is only the tool name plus the code (`GameScreen.tsx:535-555`). Clicking "Page older entries" or "Read this entry" (`memory-notebook.tsx:190-195,402-421`) cannot show what came back.
- **[Critical] The scratchpad edit and snapshot restore cannot dispatch (static inference, not run).** `restoreArgs` returns `{ scratchpad }` for a scratchpad snapshot (`memory-notebook.tsx:45-59`) and "Edit scratchpad…" prefills the same key (`:461-476`), but the closed dispatch schema for `update_memory` is built from `VALIDATION_ARG_KEYS` (`registry.ts:267-279,638-653`), which has no `scratchpad` key, and `validateToolArgs` enforces it (`tool-validation.ts:290-316`). The published schema omits it too (`docs/reference/tools/memory.json:74-90`), so the visible restore/edit is rejected with a validation issue instead of writing the note.
- **[High] No compare view and no current value.** Entries render one archived value at a time (`memory-notebook.tsx:303-400`); current structured entries appear only as ids (`:178-209`) and the desk projection has no current value field (`protocol.ts:2032-2057`). The core loop's "compare old and current side by side" and the "changed words highlighted" panel have no counterpart.
- **[High] The memory forms expose no memory fields.** The published `get_memory` schema is cursor/from_day/limit/to_day/year_index/zone_id (`docs/reference/tools/memory.json:14-35`) and `update_memory` is action/collateralValueCents/limit/verb (`:74-90`); `PlayScreen` renders exactly that schema (`PlayScreen.tsx:838-845`), so there is no section picker, entry field, patch preview or scratchpad in Manual. In Guided Farm the notebook prefills `section`/`entry_id`/`patch`/`archive` into `choice.values` where no input exists (`memory-notebook.tsx:190-195,361-364,410-415`; `action-catalog.ts:2740-2753`), so the player reviews a form that does not show what will be sent.
- **[High] The save receipt is not published.** The card says the run store does not report which entries persisted or which are unsaved (`memory-notebook.tsx:428-432`), even though memory is persisted with every state snapshot (`snapshot-storage.ts:102,297-327`). There is no client-side unsaved list either, so after a restore the player cannot tell what survived.
- **[High] Dropped entries are never marked and overflow has no day.** The banner counts a cumulative total (`memory-notebook.tsx:225-236`; `memory-desk.ts:119`) that the engine stores only as a number (`memory.ts:104-105,627-636`), so "dropped by overflow on day 60" and its link to what remains cannot be shown - the archive simply lacks the entries. A dropped entry has no row, so its disabled restore reason is invisible by construction.
- **[High] No "memory changed" journal line, and the section stamp under-reports changes.** `latestStamp` is derived only from archived entries (`memory-desk.ts:72-76`), so a brand-new entry (nothing archived) or a scratchpad write leaves the section at "never changed" (`memory-notebook.tsx:137-141,166-176`). A memory write's journal entry is the generic "update_memory: …" tool result line (`GameScreen.tsx:527-555`) in the "other" category (`language.ts:1081-1104`), not "Notebook: Plan updated - day 12".
- **[High] Raw memory ids lead the player surfaces.** Section entry buttons are labelled with the raw id (`memory-notebook.tsx:182-199`) and each archive row prints `entry.entryId` in mono (`:317-319`); the button's accessible name is the id alone. The prompt's acceptance forbids a memory id on the notebook card and archive browser.
- **[High] Section-filtered paging skips entries.** "Page older entries" sends the cursor from the unfiltered first page (`memory-notebook.tsx:402-421`; cursor from `memory-desk.ts:70`) together with the active section filter, while `paginateMemoryArchive` filters before slicing (`memory.ts:741-763`). With Plans selected, cursor 20 skips the first 20 Plans entries with no notice - exactly the "missing entry read as never existed" failure the prompt names.
- **[Medium] The browser is one fixed, oldest-first page.** Page size is a constant 20 (`memory-desk.ts:17,70`), there is no page control or "page 2 of 7", and the archive fills oldest first (`memory-notebook.tsx:243-247`), so the overwrite that just happened is on the last page. Section/reason filters only narrow the loaded page, so a section can show "(37)" and zero rows (`:250-301`).
- **[Medium] A new player sees every section and up to ten ids per section at once.** The desk projects all seven sections regardless of content (`memory-desk.ts:77-98`) and the notebook renders each with its id chips (`memory-notebook.tsx:134-209`); the prompt's new-player state is one section and the last three entries.
- **[Medium] The notebook has no heading or landmark structure.** `CardTitle` is a `div` (`card.tsx:35-43`), so "Farm notebook", "Archive browser" and "Scratchpad" are not headings (`memory-notebook.tsx:124-127,238-241,434-437`), and archive entries are not grouped under section headings - the screen-reader outline is a flat run of buttons and lists.
- **[Medium] Controls are 28 px tall and the pager has no page name.** Every notebook control uses `size="sm"` (`memory-notebook.tsx:182,252,261,275,285,355,369,378,407,462`), which is `h-7` (`button.tsx:25`), below the 44 px target; the only pager is one "Page older entries" button with no "page 2 of 7" accessible name.
- **[Medium] Overflow cannot be reached or taught.** The cap is the fixed 1000 (`memory.ts:46`); practice mode overrides rounds but not the archive limit (`manager.ts:1377-1395`), and no seed or control lowers it, so the banner and the drop lesson are effectively unreachable in a session. "Practice mode with a small archive and a deliberately tiny limit" has no server support.
- **[Medium] The restore receipt does not name what was restored.** The dialog receipt summarises the visible inputs, not the patch (`action-dialog.tsx:1043-1074`), and the result details keep only primitives such as `scratchpad` or `archiveOverflowCount` (`manager.ts:337-351`) because `update_memory` returns the whole next `MemoryState` (`registry/memory.ts:501-509`). No receipt names the restored entry, its day, the new stamp or the day.
- **[Medium] The unavailable state is all-or-nothing and effectively dead.** When memory is absent the card says "The notebook is not readable in this session. No memory was published with this turn." (`memory-notebook.tsx:87-101`), with no notebook entries beside it; but the desk always publishes a memory view (`observation.ts:3797`; `memory-desk.ts:61-128`), so the branch only occurs in tests and there is no archive-only read failure state for "Your notebook entries are still shown".
- **[Medium] The AI cockpit has no memory surface.** `AIScreen` is the run launcher/monitor (`AIScreen.tsx:61-105`) and `RunDetail`'s Records tab has no memory row; its "archive" is the evidence archive manifest (`RunDetail.tsx:816-848`), and memory is deliberately excluded from entity records (`records.ts:20-33`). The prompt's memory calls, page size and overflow count for the run are absent.
- **[Low] Small copy inconsistencies.** The reason badge prints the raw lowercase `entry.reason` (`memory-notebook.tsx:320-328`) while the filter title-cases it (`:282`); "Copy visible" flips to "Copied" and never resets, and a clipboard failure leaves it unchanged with no message (`:61-67,285-295`).
- **[Low] The notebook lives in the Info desk, not the Records desk.** It is the Info → Notebook tab (`info-desk.tsx:1225-1239`; the desk is labelled "Info" in `office-dialog.tsx:169-170`), while Records is a separate entity dialog (`records-dialog.tsx:63`). A player told to look in Records will not find it.
- **[Low] No glossary entries for patch, archive or scratchpad.** The notebook explains a patch inline (`memory-notebook.tsx:129-133`), but `GLOSSARY` (`glossary.ts:20`) has no such terms, so the explanation is not available from the handbook.
- **[Low] The memory moments have no juice.** There is no animation, sound or stamp motion for an archived entry, a restored version or an overflow banner - all three prompt moments are level 0; only the generic dialog receipt rises (`action-dialog.tsx:1065`).

## Proposed UX

- **Inline archive pager** (replace the tool detour): Prev/Next inside the Archive browser with "Showing 21-40 of 137", a page-size select (10/20/50) whose visible text and accessible name use the same numbers, and a reset to page 1 whenever a section or reason filter changes.
- **Entry rows with a human identity**: a title from the entry's text field ("Spray field 2"), the section as a title-cased badge, the day stamp and the reason; the raw id moves to a `title` attribute and a "Details" disclosure. Entry buttons read "Plans, plan 1: Spray field 2", not "plan-1".
- **Compare drawer**: select two rows (or one row plus "current"), open a two-column drawer with old and current values and changed words as `<mark>`; restore directly from the drawer. Escape closes it, focus returns to the row, and a visible close button exists.
- **Dropped marker row**: one placeholder at the head of the list - "5 entries dropped by overflow - day not recorded" (or the day once the engine attributes it) - so the gap is marked where it was, with the banner linking to it instead of saying "listed below".
- **Current value inline**: an expanded section shows each entry's current value and stamp beside the archived values, so compare has something to compare against.
- **Save receipt**: "Saved with the run: 7 sections, 41 entries, 137 archived" from the server, plus an "Unsaved" list driven by the dirty form state.
- **Memory journal line**: "Notebook: Plan updated (2 entries) - day 12", linking to the Notebook tab, with a badge on the tab when a section changed.
- **Scratchpad**: stamp the current text ("written day 12"), warn "will clear at the end of day 12", and make Edit/restore a real working form.
- **Manual memory form**: a dedicated form with a section select (counts and latest stamp), an entry select, per-section fields, a scratchpad field, and a patch preview that names the current value that will be archived - all first-class in the published schema.
- **Cockpit row**: a compact Memory row in `RunDetail`'s Records tab with calls, page size and overflow count for the run.

## Data and server needs

- `MemoryDeskView` (`protocol.ts:2045-2057`): add `archivePageSize`, `archiveOffset`, `archiveFilteredTotal`, `archiveReadError`, a dropped-entry summary with an optional day, current entry values, a save receipt, and display titles per entry. Today it carries one fixed page and a cumulative overflow number (`memory-desk.ts:17,70,104-127`).
- `MemoryArchiveDeskView` (`protocol.ts:2032-2042`): add a stable `archiveId`, an optional `currentValue` for compare, a `dropped` marker, and writer provenance (`jobId`/automation) so an automated write can be traced - `MemoryArchiveEntry` has only section, entryId, value, stamp and reason (`memory.ts:115-121`).
- Published schemas: `get_memory` needs `section`, `entry_id` and `archive` (and `action=recall` with `refs`); `update_memory` needs `patch`, `section`, `value`, `entry_id`, `scratchpad`, `confirm_delete` and `refs` (`docs/reference/tools/memory.json:14-35,74-90`; the dispatcher already accepts most of these through `VALIDATION_ARG_KEYS`, `registry.ts:638-653`).
- A readable memory result: return a bounded receipt naming the section, entry, day and archived predecessor instead of the whole `MemoryState` (`registry/memory.ts:501-509`), and project `get_memory` pages into rows the desk can render rather than dropping `items` in `primitiveDetails` (`manager.ts:337-351`).
- A memory journal entry kind carrying the section, entry count and day (the journal only records generic tool results today, `GameScreen.tsx:527-555`).
- A cockpit memory projection (calls, page size, overflow) for `RunDetail`; none exists (`RunDetail.tsx:816-848`).

## Accessibility

- Give the notebook real headings: `h2` for "Farm notebook", "Archive browser", "Scratchpad" and `h3` per section, so the archive reads as a list under headings in order. `CardTitle` is a `div` today (`card.tsx:35-43`).
- Page controls must be 44 px targets at 360 px and be named "page 2 of 7", matching the visible text; the current controls are 28 px (`button.tsx:25`).
- Entry buttons need a full accessible name (section, entry title, id), not the raw id (`memory-notebook.tsx:182-199`).
- Keep the overflow signal as a word plus icon plus text count (already `memory-notebook.tsx:225-236`), and use `role=status` only when the count changes.
- Compare view: dialog semantics, Escape closes, focus returns to the archived row, visible close button, and the old/current columns stack vertically at 360 px without horizontal overflow.
- Reduced motion: pages change without sliding and changed words are static `<mark>` highlights, never a flash.
- Keyboard path: one Tab order through the section tree, entry list and compare view, with arrow keys inside each; Enter opens an entry and Escape closes compare back to its row.
- Explain "patch" once (already `memory-notebook.tsx:129-133`) and add it to the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows a note can be overwritten and that an old version may still matter.
- **Likely misconception:** "If the notebook shows the new value, the old one is gone." The archive browser is meant to disprove it, but today it only proves it for the first 20 entries; paging further shows no values (finding C1).
- **First success:** paging back to an old plan note and reading why it changed. Today the first success is capped at the first archive page; the deeper pages are unreachable.
- **Teaching order:** what the notebook is -> what an overwrite does -> where old entries go -> what overflow means -> how to restore. The current UI teaches the first two and the last, but skips "where old entries go" beyond one page and never shows overflow in practice.
- **Safe practice:** Practice mode with a small archive and a deliberately tiny limit, so overflow can be seen without losing real notes - not possible while the cap is the fixed 1000 (`memory.ts:46`).

## Usability risks

- **Overwritten notes are assumed lost** - prevention: every overwrite links to its archived predecessor; recovery: the archive browser pages back to it. Today the link only works on page 1.
- **Overflow is silent outside the tab** - prevention: a badge on the Notebook tab and a journal line as soon as entries drop; recovery: the banner and a filter by day. The banner exists but is only seen if the player opens the tab (`memory-notebook.tsx:225-236`).
- **A rewrite looks like a new fact** - prevention: identical rewrites create no archive churn (`memory.ts:558-566,605-616`) and the entry says "unchanged"; recovery: the compare view shows the equality. The UI never says "unchanged" and there is no compare view.
- **Trust risk: a successful save is assumed for every entry** - prevention: the save receipt lists what persisted; recovery: an unsaved entry is shown in an error list after restore. Today the card says it cannot know (`memory-notebook.tsx:428-432`).
- **A missing entry is read as never having existed** - prevention: a dropped entry says "dropped by overflow", never blank; recovery: the overflow banner counts it. Today dropped entries have no row, and the filtered pager can skip entries.
- **A disabled restore has an invisible reason** - prevention: when an entry was dropped or truncated, the restore control says so and offers export instead; recovery: export the visible entries. Truncated values do explain (`memory-notebook.tsx:342-352`); dropped entries do not exist to explain.
- **Dialog trap in the compare view** - prevention: Escape closes it, focus returns to the archived row, and a visible close button exists. The compare view does not exist yet; the restore dialog already has a Close button (`action-dialog.tsx:465-467`).

## Emotional experience and pacing

- **Before:** mild unease about a notebook that changes itself.
- **During:** the reassuring archaeology of paging back through reasons and dates - currently cut short, because page 2 of the archive opens a tool dialog that shows nothing.
- **After:** confidence if the record is complete; a clear, non-panicky concern if something overflowed. The overflow banner is calm but has no day, and the save receipt says "I can't tell you", which is honest but not confidence-building.
- **Peak and ending:** the peak is finding the old note that explains a bad decision; the ending is a session restored with nothing silently missing. Today the peak is capped at page 1 and the ending is unverifiable, so the fear of quiet memory loss is reduced but not removed.

## Juice and feedback moments

- **Entry archived** (level 1): the old note folds into the archive with its stamp; reduced motion: it appears in the list; sound: none. Today: nothing - the row simply exists on the next render.
- **Version restored** (level 2): the compare view closes and the new entry stamps into the notebook; reduced motion: static stamp; sound: a soft page turn, opt-in. Today: the generic receipt rise (`action-dialog.tsx:1065`) with no memory-specific stamp.
- **Overflow surfaced** (level 2): the banner slides in with the count; reduced motion: banner appears; sound: none. Today: a static `role=status` banner with no motion and no day.

## Open questions

- Should the archive browser page newest-first (the overwrite that just happened) or oldest-first (the order entries will be dropped), or offer both with a visible sort label?
- Is a cumulative overflow total enough once it is reachable, or does the player need per-drop day attribution that the engine does not keep?
- Should structured entries be editable in the notebook, or only browsable and restorable, with editing kept to the Manual memory form?
- Should a dropped entry leave a permanent placeholder row, or is one overflow line enough if the day and count are shown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - **unmet**: paging and entry reads open the `get_memory` tool (`memory-notebook.tsx:402-421`) whose result is only readable as primitive receipt rows (`outcome-banner.tsx:218-227`); no JSON is shown, but the task cannot be completed.
- [ ] Every expensive or irreversible action has a preview and a confirmation. - **partly met**: restore has an inline confirm (`memory-notebook.tsx:353-396`) and a dialog dry run (`action-dialog.tsx:482-489`); the preview shows changed sections and a hash, not the value (`:506-560`).
- [ ] The result is visible in the journal/inbox and can be inspected. - **unmet**: the journal line is the tool name plus code (`GameScreen.tsx:535-555`) and the inbox text is `describeData` of the envelope, which renders arrays as `[N items]` (`manager.ts:318-335`).
- [ ] Every overwritten entry can be paged back with its reason and stamp. - **unmet**: page 1 yes (`memory-notebook.tsx:303-341`); older pages are unreadable (finding C1).
- [x] Archive overflow is surfaced with a count, never silent. - **met**: `role=status` banner with the count (`memory-notebook.tsx:225-236`), covered by `memory-notebook.test.ts:88-92`; reachability is still poor (M5).
- [x] The scratchpad clears only at the day boundary and a stamped copy is kept. - **met**: `phase-advance.ts:42-63,126-132`; `memory.ts:646-673`; card `memory-notebook.tsx:449-459`.
- [x] Sections, entries and the archive survive a persist and restore. - **met at the engine layer, not shown in the UI**: `snapshot-storage.ts:102,297-327` persists memory with each snapshot; the desk gives no receipt (`memory-notebook.tsx:428-432`).
- [ ] No raw section key, memory id, tool name or JSON appears on the notebook card, archive browser or compare view. - **unmet**: raw entry ids at `memory-notebook.tsx:198,318`.
- [ ] Every archive entry shows its value, its reason in plain words and its day stamp; a dropped entry says "dropped", never blank. - **unmet**: retained entries do; dropped entries are absent entirely (`memory-notebook.tsx:225-236`).
- [ ] The overflow banner appears with a count as soon as entries drop, and the restore preview shows the value to be written before commitment. - **partly met**: the banner does; the pending line (`memory-notebook.tsx:387-396`) names the stamp and target but not the value, and no current value is shown beside it.
- [ ] The archive browser works at 360 px with no horizontal overflow and returns focus to the row when closed. - **unmet**: no compare/overlay exists to close, and controls are 28 px (`button.tsx:25`); horizontal overflow is unverified static (values wrap at `memory-notebook.tsx:339-341`).
- [x] A test names the retention rule: paging back returns the previous value, and an overflow is counted, never silent. - **met at the engine layer**: `tests/unit/runner/memory-limits-archive.test.ts:101-181` checks archive pagination without omissions and a counted overflow; no UI test covers the browser's paging.

## Core dependencies (out of scope)

- The archive retention limit, oldest-first drop order, cumulative overflow count and any day attribution are engine-owned (`memory.ts:46,54-64,104-105,627-636`); the UI displays what the engine keeps and never reconstructs a dropped entry.
- Cursor pagination semantics (index cursors over filtered lists) are engine-owned (`memory.ts:741-763`).
- Structured/legacy patch parsing and scratchpad clearing are engine-owned (`memory.ts:349-445,646-673`).
- Persistence of the archive is engine-owned (`snapshot-storage.ts:297-327`); the UI shows the save receipt and the restore result.
- A practice archive limit or seeded overflow needs a run option; practice mode only overrides rounds today (`manager.ts:1377-1395`).
- An automation job id on archive entries needs `MemoryArchiveEntry` to carry it (`memory.ts:115-121`).
- Any value the engine does not retain keeps an honest "no longer available" state instead of a UI guess.
