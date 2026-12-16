# Id uniqueness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/03-id-uniqueness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine mints ids above a persisted high-water mark and the desk lists records with a cross-kind duplicate warning, but no player surface shows retired or minted counts, a sell/re-buy pivot, a per-tick check or an exported id evidence trail.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/integrity/03-id-uniqueness-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 201 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Sell then re-buy mints new ids and never reuses a retired one | UNEXPECTED FAIL | Error: POST /sessions/f7387ec9-7ed9-49da-95e3-64919592bbb0/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_2aec632b-a448-4b8c-a403-680686bc039f","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_machine","message":"Unknown argument machineId"}]}} · expect(received).toBe(expected) /… (artifact: ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-03-4e3b3-never-reuses-a-retired-one-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-032/extra-prompts-integrity-03-4e3b3-never-reuses-a-retired-one-/error-context.md) |
| The cross-check covers all twelve collections plus machine and operator ids | gap holds | gap: there is no cross-collection check and the registry counts only the kinds present in this run - no twelve-collection plus machine/operator coverage is stated [assertion: Error: expect(locator).toBeVisible() failed] |
| A collision names both owners and both collections | gap holds | gap: a duplicate is a one-line warning listing kinds, with no collision card naming both owners (record ids) and both collections [assertion: Error: expect(locator).toBeVisible() failed] |
| A tick where the check did not run is shown as "not checked", never "passed" | gap holds | gap: there is no per-tick check, so its third "not checked" state does not exist; the registry has no tick column at all [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw collection key or JSON appears on the registry; ids are monospace and always… | gap holds | gap: the registry chips print raw collection keys (e.g. "herd ×3") and no display name sits beside them [assertion: Error: expect(locator).toBeVisible() failed] |
| The uniqueness badge states how many collections were checked | gap holds | gap: the registry badge states visible records and kinds, never how many collections were checked [assertion: Error: expect(locator).toBeVisible() failed] |
| The sell and buy dialogs state the id consequences before commitment, and the registry… | gap holds | gap: no sell or buy dialog states id consequences ("ids retired, not freed" / "new ids will be minted") and no registry receipt names a minted id range [assertion: Error: expect(locator).toBeVisible() failed] |
| The registry works at 360 px without horizontal overflow and the collision card returns… | gap holds | gap: no collision card exists, so its focus return cannot be exercised [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the pivot rule: sell then re-buy mints new ids and no retired id is reused | gap holds | gap: no labelled probe names the pivot rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Sell then re-buy mints new ids and never reuses a retired one` fails before its gap marker: Error: POST /sessions/f7387ec9-7ed9-49da-95e3-64919592bbb0/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_2aec632b-a448-4b8c-a403-680686bc039f","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_machine","message":"Unknown argument machineId"}]}} · expect(received).toBe(expected) /….

### Notes

- The turn is rejected at the API boundary with HTTP 400 `{"code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"sell_machine","message":"Unknown argument machineId"}]}}` for the spec's deliberate `sell_machine` call with `machineId: 'ux-no-such-machine'`; the spec then expects a tool-level refusal whose payload matches `UNKNOWN_MACHINE`, but no turn result is returned.

<!-- test-run-evidence:end -->

## What the prompt asks for

- A registry of the twelve id collections plus machine and operator ids, each with its uniqueness promise.
- Retirement made visible: selling frees an array slot but never an id.
- Safe re-buy: new livestock and machines get new ids even when array length returns to its old size.
- Fresh notices: a notice minted after a pivot still gets a new id.
- A cross-collection check: one id must not appear in two places.
- A seeded-year evidence path: a sell/re-buy pivot shows no recycled id at any validated tick.
- A pivot timeline, a collision card, a notice card and a per-tick strip with collections checked.
- Sell and buy previews that state id consequences before commitment, plus an in-dialog receipt.
- Export id evidence and a season-level run report section.
- Keyboard access, 360 px card collapse, monospace copyable ids always paired with display names.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Identity registry | partial | partial | no | `integrity-desk.tsx:810-839` lists visible records by kind; `records-dialog.tsx:18-102` is a raw records browser |
| Active / retired / minted counts | no | no | no | `integrity-desk.tsx:823-826` says the run store does not publish them |
| Uniqueness badge with collections checked | no | no | no | no badge exists; only `N visible records` and `N kinds` at `integrity-desk.tsx:819-822` |
| Sell pivot states ids retire | no | no | no | the sale ticket is priced lines (`market-depth.tsx:212-213`); the deal summary is cash only (`action-dialog.tsx:694-729`) |
| Re-buy marks ids as new | no | no | no | receipt flavor names the herd book (`action-dialog.tsx:870-881`) but no id is shown |
| Notice freshness after a pivot | no | no | no | stable notice ids exist in `core/ids.ts:178-203`; no notice card displays the dedup result |
| Cross-collection duplicate check | partial | partial | no | `integrity-plan.ts:808-822` and `integrity-desk.tsx:1800-1815` compare ids across kinds in the visible slice |
| Pivot timeline | no | no | no | no component reads a sell/re-buy pivot |
| Per-tick duplicate check | no | no | no | no day picker or per-tick strip exists |
| Collection picker by display name | partial | partial | no | `records-dialog.tsx:60-70` filters raw kinds; `entity-options.ts:410-448` labels options with raw ids |
| Export id evidence | no | no | no | the only drawer is per-record (`integrity-desk.tsx:1818-1871`) |
| Empty state | no | no | no | `RegistryCard` renders zero-count badges with no teaching copy |

Legend: yes = the surface exists and reads the real value; partial = something is shown but not the required evidence; no = absent.

## Gaps

- `RegistryCard` counts only the record slice on the wire; it cannot show retired ids, minted totals or a highest id, and it says so instead of offering a path (`integrity-desk.tsx:823-826`).
- A sale receipt shows head removed and head remaining in the journal (`integrity-desk.tsx:1131-1146` reads `headCount` / `remainingHead`), but the engine's `removedAnimalIds` (`livestock-value.ts:44-52`) never reaches the player.
- The registry chips render `kind: id` (`integrity-desk.tsx:159`) - a raw collection key - rather than a display name with the id one layer down.
- `dedupeWarnings` groups by id and keeps a set of kinds (`integrity-plan.ts:808-814`), so two records of the same kind sharing an id are not flagged, and only the visible slice is checked.
- There is no "new" tag on a re-bought entity, no pivot timeline, no notice card, no per-tick strip, no export and no empty state.
- The work-order allocator already keeps a high-water mark (`scheduler/work-orders.ts:28-66`, `invariants.ts:1331-1341`), but no surface tells the player that pruning an order cannot recycle its id.
- The registry cannot be opened from a sale or a purchase; it lives in the Integrity desk inside the office dialog (`office-dialog.tsx:270`).

## Proposed UX

- Turn Integrity > Records into **Identity Registry** with a header strip: "14 collections checked · 0 collisions", where 14 is the count the check actually covered.
- One row per collection: icon + display name (Cattle, Machines, Notices, Operators...), active, retired, minted total, highest id, and a badge that is icon + word (`unique`, `collision`, `not checked`).
- Retired ids are a disclosure inside the row (`3 retired · H-012, H-013...`), not a second table; the raw id is monospace and copyable.
- Sale ticket adds one line: "3 head leave. Their ids stay retired and will never be reused." The buy dialog adds: "3 new ids will be minted: H-024 to H-026."
- After commit, the receipt keeps a short id receipt: minted range, retired ids kept, new minted total, and a link to the registry row.
- **Pivot timeline** (one layer down from the registry): sell and re-buy rows with counts before and after and the ids minted in between; the row closes with a static before → after.
- **Collision card**: shared id, both collections, both owners and the day; Enter opens it from its row and Escape returns focus to the row.
- **Notice card**: notice id, its base event key and the dedup result after a pivot.
- **Per-tick strip**: bounded day picker inside the season, "collections checked: 14 of 14" before running, then duplicates found or "not checked" - never a green pass.
- **Empty state**: "No ids minted yet. Your first animal or machine will start the registry."
- Primary flow: notice the registry -> sell a group -> read the retirement line -> re-buy -> see the new tag and higher minted total -> open the pivot timeline -> run the tick check -> export.

## Data and server needs

- A typed `IdentityCollectionView` per collection: `{ kind, displayName, active, retired, mintedTotal, highestId, promise }`; the run store already has unique-id invariants to source the collection list (`invariants.ts:1290-1385`).
- A retired-id list (bounded) or at least a retired count and highest id, since the registry cannot derive retirement from the visible records.
- Sale and purchase result fields carrying minted/retired ids; `removedAnimalIds` exists in the engine (`livestock-value.ts:44-52`) but the journal witness keeps only primitive details (`language.ts:425-438`).
- A per-tick check route that reads snapshot id sets and returns `{ day, collectionsChecked, collectionsTotal, duplicates }` with an explicit `notChecked` reason.
- `noticeDedupReport` (`invariants-notice-dedup.ts:23-52`) projected to the notice card instead of recomputed in the UI.
- An export route for the pivot timeline and id sets, and a run-report id section.

## Accessibility

- Ids are monospace, grouped and copyable; the display name always comes first and the id one layer down.
- Uniqueness state is icon + word, never colour alone; `retired` and `new` are distinct words.
- The registry is a keyboard table: rows in order, Enter opens a collection or collision card, Escape returns focus to the row.
- 360 px: the table collapses to per-collection cards with labelled counts and no horizontal overflow; Check all and Export are 44 px targets.
- Reduced motion: pivot rows appear statically; sound is opt-in and never the only carrier.
- The badge's accessible name includes "14 of 14 collections checked" and matches the visible text.

## Player mental model and learnability

- **Prerequisites:** each animal or machine is a distinct object with an id, and an id is a name, not a count.
- **Likely misconception:** selling an animal frees its id for the next purchase. The retired list and the buy dialog's minted range contradict it before commitment.
- **First success:** sell one animal, buy one back, and see a different id with a `new` tag.
- **Teaching order:** registry -> sell pivot -> re-buy pivot -> notice path -> cross-collection check.
- **Safe practice:** the per-tick check and any probe run on a practice snapshot; the live farm's ids are never reused to prove a point.

## Usability risks

- **A reused id looks like the old animal** - prevention: the `new` tag and the retired list; recovery: open the pivot timeline.
- **Equal counts hide a collision** - prevention: the check compares ids, not lengths; recovery: the collision card names both owners.
- **A green badge that checked one collection** - prevention: the badge states collections checked; recovery: run the full check.
- **A missing tick check read as a pass** - prevention: "not checked" is a third state; recovery: run that day.
- **A disabled re-buy with an invisible reason** - prevention: the control stays visible with "id still referenced by a pledge"; recovery: release the reference or pick another pen.
- **An id shown as decoration** - prevention: display name first, id one layer down; recovery: the timeline explains each minted id.

## Emotional experience and pacing

- **Before:** curiosity - the pivot is a small experiment.
- **During:** careful comparison as counts shrink and grow back.
- **After:** confidence when every new id is genuinely new.
- **Peak and ending:** the peak is the re-buy that mints a fresh id; the ending is an exported registry with no collisions.

## Juice and feedback moments

- **New id minted** (level 1): the id appears with a small `new` tag; reduced motion: instant; sound: none.
- **Pivot completes clean** (level 2): the timeline row closes with before and after counts; reduced motion: static row; sound: one soft confirmation, opt-in.
- **Collision found** (level 2): the amber card holds both owners; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should students see raw ids at all, or only names with ids one layer down?
- How many collections before the registry needs grouping or search rather than one flat list?
- Should retired ids stay visible for the whole season, or only inside the pivot evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Sell then re-buy mints new ids and never reuses a retired one.
- [ ] The cross-check covers all twelve collections plus machine and operator ids.
- [ ] A collision names both owners and both collections.
- [ ] A tick where the check did not run is shown as "not checked", never "passed".
- [ ] No raw collection key or JSON appears on the registry; ids are monospace and paired with a display name.
- [ ] The uniqueness badge states how many collections were checked.
- [ ] The sell and buy dialogs state id consequences before commitment, and the receipt names the minted range after.
- [ ] The registry works at 360 px without horizontal overflow and the collision card returns focus to its row.
- [ ] A test names the pivot rule: sell then re-buy mints new ids and no retired id is reused.

## Core dependencies (out of scope)

- Id minting and uniqueness across collections are engine authority; the UI displays the sets and the verdict.
- Notice deduplication is engine-owned; the notice card shows its result rather than computing a new id.
- If the engine does not expose a collection, the registry shows "not available" instead of an empty row that looks unique.
