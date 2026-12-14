# Catalog reference ban farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/09-catalog-reference-ban-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine proves at create, restore and every commit that state holds no live catalog objects and stamps each run with a catalog hash, but the player never sees a binding chip, an id-versus-definition row, a catalog diff, a reload compare or a field-level leak card.

## What the prompt asks for

- Every stored catalog reference shows the copied id and the resolved definition as two separate, labelled things.
- A run header shows which catalog bundle the run was saved against, with a pinned badge.
- Tools that copy catalog data into state keep ids, never object references.
- A practice catalog edit proves the saved run is unchanged between sessions.
- A reload compare proves a serialized snapshot contains ids, not embedded catalog objects.
- A seeded year stays decoupled from catalog edits throughout.
- A leak card names the state field that holds a catalog object, with its field path and object type.
- A bundle mismatch, an unresolved id and an unavailable hash are shown honestly - "unavailable" is never rendered as "matches".
- An empty state explains that a finished run is what pins a save to a bundle.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Binding chip with bundle hash | no | no | no | Game header carries no catalog field (`GameScreen.tsx:751-765`); `SessionView` has no catalog hash (`protocol.ts:572-600`) |
| Pinned badge and saved day | no | no | no | No binding component exists in `components/game/` |
| Stored id vs resolved definition | no | no | no | One `EntityRecordView` per object with a single id/label/fields (`protocol.ts:636-644`; `records.ts:178-231`) |
| Catalog hash visible in evidence | partial | no | no | Manifest card shows `catalogHash` (`RunDetail.tsx:250-279`, value at 271-275) |
| Catalog edit does not affect a saved run | no | no | no | `/api/catalog` is read-only (`config.ts:60-75`); no catalog editor exists |
| Reload compare of stored ids | no | no | no | Replay shows frames and hashes only (`RunDetail.tsx:284-484`); no stored-id projection |
| Leak card with field path | no | no | no | `assertNoCatalogReferences` throws a count, not a path (`catalog-reference.ts:106-116`) |
| Guard verdict visible to the player | no | no | no | Guard runs engine-side at `facade.ts:219,269-280,307,349` and `dispatcher.ts:396` |
| Seeded binding evidence / export | no | no | no | No integrity action exports a binding report |
| Unresolved id shown honestly | no | no | no | Records fall back to the raw id with no "unresolved" state (`records.ts:99-123`) |
| Empty state | no | no | no | No surface to carry one |

Legend: yes = fully supported today; partial = some evidence or engine backing but no complete player-facing path; no = nothing in the dashboard.

## Gaps

- The no-reference guard is real but invisible: `createRun` (`facade.ts:219`), `restoreRun` before cloning and after (`facade.ts:269`, `279`), every phase commit (`facade.ts:307`, `349`) and every dispatch (`dispatcher.ts:396`) call `assertNoCatalogReferences`.
- The guard's failure is unhelpful even to a developer: `sharedCatalogReferences` returns objects (`catalog-reference.ts:96-103`) and `assertNoCatalogReferences` throws `farm state embeds N catalog object reference(s)` with no field path (`catalog-reference.ts:106-116`). A player could never act on it.
- `detachCatalogReferences` clones catalog-owned leaves at the commit boundary (`catalog-reference.ts:124-186`), which is why the guard can pass after event systems build records from catalog definitions - the mechanism the prompt wants explained is entirely hidden.
- The bundle hash exists in three places but never reaches the game: `LoadedCatalogBundle.hash` (`loader.ts:122-130`), `hashCatalogBundle` (`loader.ts:421-440`), `/api/catalog` `contentHash` (`protocol.ts:114-127`, route `config.ts:60-75`) and `RunManifestView.catalogHash` (`protocol.ts:159`; written at `run-manifest.ts:57-63`). The only render is the RunDetail Manifest card (`RunDetail.tsx:271-275`).
- `$catalog` is defined in the frontend store (`api/queries.ts:19`) but no component consumes it; only the prefetch loop touches it (`queries.ts:82`).
- `TurnContext` (`protocol.ts:1191-1219`) and `SessionView` (`protocol.ts:572-600`) carry no catalog identity, so the Guided Farm header cannot show a pinned bundle even if it wanted to.
- Records are single-line objects: the office list renders `record.id` and `record.label` together (`office-dialog.tsx:568-590`), and the Integrity desk's Selected record shows id, label and a Copy id button in one row (`integrity-desk.tsx:596-611`) - there is no column that separates "what was stored" from "what the catalog resolves it to today".
- No reload compare exists; the closest surface is the replay frame/diff view (`RunDetail.tsx:284-484`), which compares engine states, not stored ids versus embedded objects.
- There is no catalog editor at all, so the prompt's central proof - edit a price, see the run unchanged - has no place to happen.
- An id that no longer resolves is indistinguishable from one that does: `labelOf` simply returns undefined (`records.ts:117-123`).

## Proposed UX

- **Binding chip** in the Guided Farm header beside the day badge: `🧷 Saved with catalog bundle ab12 · 3 stored ids`, with a "pinned" word, not a colour. It is one chip, not a panel; pressing it opens the Integrity desk on its Catalog Binding card.
- **Catalog Binding card** in the Integrity desk, above the chain cards: bundle short hash first, full hash behind a "Show full hash" disclosure, saved day, id count, and a pinned badge. When the current catalog differs, both hashes appear on one line with the word "differs".
- **Id row** (one row per stored reference): collection, stored id in monospace, resolved definition in a subordinate column, and a "copied id" badge. The definition is never merged into the id cell.
- **Catalog diff card**: field, old value, new value, and a standing sentence "Affects new runs only - this run is pinned" whenever the run has a bundle.
- **Leak probe** (labelled test, practice run only): pick a state field, inject a catalog object, and get either "No leak - this field stores ids" or an amber Leak card naming the field path and the object type. The live run is never touched.
- **Reload compare**: press Reload, and see the stored id set before and after with added, removed and unchanged rows; a leaked object appears as `object @ field.path`, never as an id.
- **Primary flow:** notice the chip -> open the binding card -> inspect one id row -> edit a practice catalog price -> read "Saved run unchanged" -> reload and compare -> run the leak probe.
- **Unresolved id**: the row shows the stored id, the last known name in muted text, and the word "unresolved" - never an empty definition.
- **Empty state:** "No saved run yet. Finish a run to pin it to a catalog bundle."

## Data and server needs

- Add `catalogHash` (plus a short display form) to `SessionView` or `TurnContext`; neither carries it today (`protocol.ts:572-600`, `1191-1219`).
- A `CatalogBindingView` in `protocol.ts`: `{ bundleHash, savedDay, idCount, pinned, mismatched, ids: { collection, storedId, resolvedName?, resolvedType? }[] }`.
- A structured leak verdict with field paths from the walk in `sharedCatalogReferences` (`catalog-reference.ts:96-103`); today only objects are returned and only a count is thrown.
- A practice catalog editor and a practice run route; `/api/catalog` is read-only (`config.ts:60-75`).
- A reload-compare projection over the opening state and latest snapshot already stored by the run store (`run-store.ts:486`).
- An "unresolved" representation: `resolved: null` with the raw id preserved.
- The binding report export can reuse the report download pattern in `EvidenceCard` (`evidence-card.tsx:115-131`).

## Accessibility

- Hashes are monospace, grouped and copyable; the short form is read first and the full value is one disclosure down.
- The id and the definition are separated by column headers and by each cell's accessible name, so the distinction survives a screen reader.
- The binding table is a real table with row headers; the leak card is reachable from its row with Enter.
- Pinned, leaked, mismatched and unresolved are icon + word, never colour alone.
- Reduced motion: the diff appears without sliding; sound is opt-in.
- An unavailable hash is the word "unavailable" in its own cell shape, not a blank or a dash.

## Player mental model and learnability

- **Prerequisites:** the student knows a catalog defines items and that the farm state records what the farm owns.
- **Likely misconception:** "Editing the catalog changes my saved farm." The diff card answers with "Affects new runs only" and the chip answers with "pinned".
- **First success:** editing a practice catalog price and seeing the saved run's ids and behaviour unchanged.
- **Teaching order:** binding chip -> id versus definition -> catalog edit -> reload compare -> leak probe.
- **Safe practice:** the edit and the leak probe run on a practice catalog and a practice run, never the live one.

## Usability risks

- **A catalog edit silently changes an old run** - prevention: the pinned chip and the diff card; recovery: file the finding and keep both hashes.
- **An id is mistaken for its definition** - prevention: two labelled columns with different type; recovery: open the row to see both.
- **A reload embeds objects** - prevention: the reload compare; recovery: the leak card names the field.
- **Trust risk: a bundle hash that does not match the run** - prevention: saved and current hashes shown together with the word "differs"; recovery: report the mismatch, never show "matches".

## Emotional experience and pacing

- **Before:** curious - a catalog feels shared, so why not my farm?
- **During:** careful comparison of id, definition and bundle, one row at a time.
- **After:** secure when the edit leaves the run identical.
- **Peak and ending:** the peak is the catalog edit leaving the saved run unchanged; the ending is a binding report the player would trust. Remove the unease that a save is a live window into a changing catalog.

## Juice and feedback moments

- **Binding verified** (level 1): the chip settles with both hashes matching and the word "pinned"; reduced motion: instant; sound: none.
- **Catalog edit does not affect the run** (level 2): the diff card holds on "new runs only"; reduced motion: static; sound: none.
- **Leak found** (level 2): an amber card with the field path; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should students ever edit the catalog, or only the operator?
- How much of a hash is useful before it becomes noise - four characters, eight, or full on demand?
- Should a run pin its bundle forever, or follow a catalog update by explicit choice?
- Is the binding a student-facing concept or a developer diagnostic that happens to live in the Integrity desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Stored state shows catalog ids, never object references.
- [ ] A catalog edit between sessions does not change a saved run's stored ids or behaviour.
- [ ] The run header shows the bundle it was saved against.
- [ ] A held reference is shown as a leak with the field named.
- [ ] An unavailable hash says "unavailable", never "matches".

## Core dependencies (out of scope)

- Catalog loading and hashing, and the no-reference guard, are engine authority (`loader.ts:421-440`, `catalog-reference.ts:106-116`); the UI displays the binding and the guard verdict.
- Serialization and reload of state belong to the engine; the compare view only shows what was stored.
- A practice catalog editor and a field-path leak report are engine/server work before the diff and leak probes can exist.
- If a bundle hash is not published, the binding card keeps an honest unavailable state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The no-reference guard is real but invisible: `createRun` (`facade.ts:219`), `restoreRun` before cloning and after (`facade.ts:269`, `279`), every phase commit (`facade.ts:307`, `349`) and every dispatch (`dispatcher.ts:396`) call `assertNoCatalogReferences`.
  - The guard's failure is unhelpful even to a developer: `sharedCatalogReferences` returns objects (`catalog-reference.ts:96-103`) and `assertNoCatalogReferences` throws `farm state embeds N catalog object reference(s)` with no field path (`catalog-reference.ts:106-116`). A player could never act on it.
  - `detachCatalogReferences` clones catalog-owned leaves at the commit boundary (`catalog-reference.ts:124-186`), which is why the guard can pass after event systems build records from catalog definitions - the mechanism the prompt wants explained is entirely hidden.
  - The bundle hash exists in three places but never reaches the game: `LoadedCatalogBundle.hash` (`loader.ts:122-130`), `hashCatalogBundle` (`loader.ts:421-440`), `/api/catalog` `contentHash` (`protocol.ts:114-127`, route `config.ts:60-75`) and `RunManifestView.catalogHash` (`protocol.ts:159`; written at `run-manifest.ts:57-63`). The only render is the RunDetail Manifest card (`RunDetail.tsx:271-275`).
  - `$catalog` is defined in the frontend store (`api/queries.ts:19`) but no component consumes it; only the prefetch loop touches it (`queries.ts:82`).
  - `TurnContext` (`protocol.ts:1191-1219`) and `SessionView` (`protocol.ts:572-600`) carry no catalog identity, so the Guided Farm header cannot show a pinned bundle even if it wanted to.
  - Records are single-line objects: the office list renders `record.id` and `record.label` together (`office-dialog.tsx:568-590`), and the Integrity desk's Selected record shows id, label and a Copy id button in one row (`integrity-desk.tsx:596-611`) - there is no column that separates "what was stored" from "what the catalog resolves it to today".
  - No reload compare exists; the closest surface is the replay frame/diff view (`RunDetail.tsx:284-484`), which compares engine states, not stored ids versus embedded objects.
  - There is no catalog editor at all, so the prompt's central proof - edit a price, see the run unchanged - has no place to happen.
  - An id that no longer resolves is indistinguishable from one that does: `labelOf` simply returns undefined (`records.ts:117-123`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
