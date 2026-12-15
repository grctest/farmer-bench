# Catalog reference ban - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/09-catalog-reference-ban-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine proves at create, restore and every commit that state holds catalog ids rather than live catalog objects and stamps each run with a catalog hash (`catalog-reference.ts:96-116`, `facade.ts:219`, `:269`, `:307`, `:343-349`), but the player sees only a truncated hash chip and, deep on the Runs page, two unlabelled hash rows: there is no id-versus-definition table, catalog diff, leak card or reload compare.

## What the prompt asks for

- Every stored catalog reference shows the copied id and the resolved definition as two separate, labelled things.
- The run header shows the catalog bundle the run was saved against, with a "pinned" badge.
- Tools that copy catalog data into state keep ids, never object references.
- Editing a catalog register between sessions leaves the stored run unchanged.
- A serialized and reloaded snapshot still contains ids, not embedded catalog objects.
- A seeded year stays decoupled from catalog edits throughout.
- A Binding card (bundle hash, saved day, id count), an id row, a catalog diff marked "affects new runs only", a leak card with field path and object type, and a reload compare of added/removed/unchanged ids.
- Honest states: an unavailable hash says "unavailable", never "matches"; a mismatch or held reference is never hidden.
- A receipt ("Saved run unchanged - bundle #ab12 - 3 stored ids") that persists until dismissed.
- Grouped, copyable monospace hashes; keyboard table; icon + word states; 360 px stacking; 44 px copy targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run pinned to a catalog bundle | partial | partial | partial | Header chip `catalog {shortHash}` (`farm-summary.tsx:308-319`); full pin in the Rollback panel (`history-desk.tsx:611-614`); manifest rows (`RunDetail.tsx:290-305`) |
| Saved bundle vs current bundle | no | no | partial | Records tab badge `catalog bound/mismatch` plus two hash rows (`RunDetail.tsx:806-835`), fed by `runs.ts:759-776` |
| Stored id vs resolved definition | no | no | no | Record chips show `kind: id` only (`integrity-desk.tsx:139-164`) |
| Catalog diff, "new runs only" | no | no | no | No diff route; provenance register compares only current vs run hash (`evidence-card.tsx:230-247`) |
| Leak card with field and type | no | no | no | `assertNoCatalogReferences` throws a count, not a path (`catalog-reference.ts:111-115`) |
| Reload compare of id sets | no | no | no | Snapshots drawer lists state hashes, not ids (`history-desk.tsx:472-499`) |
| Copy the full hash | partial | partial | no | Chip copies the full hash (`farm-summary.tsx:311-317`); `shortHash` truncates at 12 (`format.ts:45-47`) |
| Honest "unavailable" hash | partial | no | partial | `note` when the run pins no hash (`runs.ts:771-775`); chip is hidden when undefined (`farm-summary.tsx:308`) |
| Resume blocked on mismatch | partial | partial | no | Server refuses with a catalog message (`manager.ts:1678`); no card explains it |
| Persistent binding receipt | no | no | no | No binding surface exists |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The guard is engine-authoritative and already runs on every boundary: create (`facade.ts:219`), restore before cloning and after (`:269`, `:279`), each phase end (`:307`), with `detachCatalogReferences` at the commit boundary and a re-check after (`:343-349`), and the dispatcher checks before a call (`dispatcher.ts:417`). None of these verdicts is published to the dashboard.
- `restoreRun` refuses a snapshot whose catalog hash differs from the loaded catalog (`facade.ts:260-266`), and resume names the two short hashes when they differ (`manager.ts:1678`). The player meets this as a generic error, not a binding card.
- The data is nearly all there: `RunIntegrityView.catalogBinding` already carries `runCatalogHash`, `currentCatalogHash` and `matches` (`protocol.ts:761-765`), built at `runs.ts:733-776`. It lacks a saved day, an id count and a status word.
- The chip is an unlabelled truncation (`farm-summary.tsx:313-319`): 12 characters plus an ellipsis, no "short" label, no copy confirmation, and it disappears entirely when the hash is missing, so absence reads as nothing rather than "unavailable".
- `RunIntegrityTabs` appears only after the player presses "Verify (read-only)" (`RunDetail.tsx:179-228`); the catalog binding is three clicks into an operator surface.
- The only id-shaped table is the record chip list in the Integrity desk (`integrity-desk.tsx:139-164`); no row pairs an id with the definition the catalog resolves today.
- There is no catalog diff: the catalog bundle is hashed as a whole (`loader.ts:421-428`) and the provenance register is a flat constant list (`evidence-card.tsx:230-247`), so nothing names which entry changed.
- `RunIntegrityView` cannot represent a leak: the store view carries no reference scan, and the engine's `sharedCatalogReferences` returns objects without field paths (`catalog-reference.ts:96-103`).
- A reload compare has no projection: the snapshots drawer shows seq, tick, clock and `stateHash` only (`history-desk.tsx:472-491`).
- `runCatalogHash: runCatalogHash ?? 'not recorded'` puts a sentence in a hash field (`runs.ts:764`), which invites the UI to print it as if it were a hash.

## Proposed UX

- **Binding chip** in the Guided Farm run header beside the existing catalog chip: `🧷 Catalog bundle ab12… · pinned · 3 ids`. The full hash is on hover and Copy. Status is a word: `pinned` (saved = current), `changed` (saved ≠ current), `unavailable`.
- **Binding card** (Integrity desk > Boundaries > Catalog binding): bundle short hash with copy, saved day, stored id count, and a two-column "Saved bundle / Current bundle" with a worded verdict (`matches`, `differs`, `unavailable`). A mismatch is a worded finding, not a colour.
- **Id table**: one row per stored id - collection, stored id (monospace), resolved name today, and status `resolves` / `no longer resolves` / `not checked`. A `copied id` badge sits on the id column, never merged with the name.
- **Catalog diff**: field, saved value, current value, and the fixed line "Affects new runs only - saved runs keep their stored ids" whenever the run is pinned. Empty: "The catalog matches this run."
- **Practice catalog edit** (labelled test): edit one entry in a practice catalog; the preview names entry, old -> new and repeats the saved-run promise; confirming shows the diff card and the unchanged id table.
- **Reload compare**: "Reload and compare" re-serializes the snapshot and lists added / removed / unchanged ids with counts that sum to the stored total; an embedded object is a leak row, not an id.
- **Leak card**: red finding with field path and object type when the server publishes one; otherwise "No held reference was published for this run", never a green pass. Acknowledge and Report reuse the Findings card pattern (`integrity-desk.tsx:1154-1225`).
- **Primary flow:** open the header chip -> read bundle, saved day and id count -> pick an id -> see id and definition side by side -> edit a practice catalog entry -> see the diff and the unchanged run -> reload and compare -> file or dismiss the receipt.
- **Empty state:** "No saved run yet. Finish a run to pin it to a catalog bundle."

## Data and server needs

- Extend `RunIntegrityView.catalogBinding` (`protocol.ts:761-765`) with `savedDay`, `storedIdCount`, `status: 'match' | 'mismatch' | 'unavailable'` and make `runCatalogHash` optional so "unavailable" is a state, not a sentence (`runs.ts:764`).
- Add `storedIds: { collection, id, resolvedLabel, resolves }[]` (bounded) to the integrity route; the run state and `context.catalog` are both in hand at `runs.ts:713-720`.
- Add a catalog diff projection: compare the manifest bundle register with the current one row by row; `catalogProvenanceRegister()` (`runs.ts:675`) already exposes the current register.
- Add a reload compare built from `listSnapshots` / `readSnapshotStates` id sets, or a bounded `reloadCompare` block on the integrity route.
- A leak report needs a read-only walker that returns field paths and object types on top of `sharedCatalogReferences` (`catalog-reference.ts:96-103`); until then the card keeps an honest unavailable state.
- `redactSeeds` does not touch catalog hashes or ids; no redaction change is needed.

## Accessibility

- Hashes are grouped in 8-character blocks (`groupedHash`, `lens-library.tsx:36-39`), with the short form labelled "short" and Copy always yielding the full value.
- Id and name are distinguished by column headers and a `copied id` badge, not by styling alone.
- Pinned, changed, leaked and unavailable are icon + word in the accessible name, never colour alone.
- Keyboard: the chip opens the card, arrows move between id rows, Enter opens a row, Escape closes it and returns focus to the chip.
- 360 px: the id-versus-definition row stacks into two labelled lines with no horizontal scroll; Copy is a 44 px target named "Copy id COL-1".
- Reduced motion: the diff appears without sliding; sound is opt-in and off by default.

## Player mental model and learnability

- **Prerequisites:** the student knows a catalog defines items and that farm state records what the farm owns.
- **Likely misconception:** "editing the catalog changes my saved farm" - the diff card says "affects new runs only" in the same view as the unchanged id.
- **First success:** editing a practice catalog price and watching the saved run's id table stay identical.
- **Teaching order:** binding chip -> id versus definition -> catalog edit -> reload compare -> leak probe.
- **Safe practice:** the edit and the leak probe run on a practice catalog and a practice run; the live run is never edited to demonstrate.

## Usability risks

- **A catalog edit silently changes an old run** - prevention: the pinned chip and the diff card; recovery: file the finding with both hashes.
- **An id is mistaken for its definition** - prevention: two labelled columns and the `copied id` badge; recovery: open the row to see both.
- **A truncated hash is read as the full bundle id** - prevention: the short form is labelled and Copy yields the full hash; recovery: expand the row to compare both hashes.
- **Trust risk: the chip says "pinned" while the current bundle differs** - prevention: saved and current hashes always shown together with a worded verdict; recovery: report the mismatch.
- **A reload embeds catalog objects** - prevention: the reload compare flags non-id rows; recovery: the leak card names the field.
- **A missing hash is read as a match** - prevention: the `unavailable` word occupies the hash slot; recovery: re-open the run from the store and show its last read time.

## Emotional experience and pacing

- **Before:** curious - catalogs are meant to be shared and edited.
- **During:** careful comparison of id, definition and bundle, one row at a time.
- **After:** secure when the edit leaves the saved run untouched.
- **Peak and ending:** the peak is the catalog edit that changes nothing in the saved run; the ending is a binding report the player would trust to hand to a lender.

## Juice and feedback moments

- **Binding verified** (level 1): the two hashes settle side by side with a `matches` word; reduced motion: instant; sound: none.
- **Catalog edit does not affect the run** (level 2): the diff card holds on "new runs only" while the id table stays still; reduced motion: static; sound: none.
- **Leak found** (level 2): an amber card with the field path; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should students ever edit the catalog, or only the operator on the evidence side?
- How much of a hash is useful before it is noise - 8, 12, or only the short form with Copy?
- Should a run pin its bundle forever, or may the player choose to adopt a newer catalog?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Stored state shows catalog ids, never object references.
- [ ] A catalog edit between sessions does not change a saved run's stored ids or behaviour.
- [ ] The run header shows the bundle it was saved against.
- [ ] The id row shows the stored id and the resolved definition as two labelled columns, never one merged value.
- [ ] The bundle chip names the saved and current bundles together; a mismatch is a worded finding, not a colour.
- [ ] The reload compare lists added, removed and unchanged ids with counts that sum to the stored total.
- [ ] An unavailable hash says "unavailable", never "matches".
- [ ] A held reference is shown as a leak with the field named, or as unavailable - never as a pass.
- [ ] A test would fail if editing a catalog entry changed a saved run's stored id set.

## Core dependencies (out of scope)

- Catalog loading and hashing (`loader.ts:421-428`) and the no-reference guard (`catalog-reference.ts:106-116`) are engine authority; the UI only displays the binding and the verdict.
- Serialization and reload of state belong to the engine; the compare view shows what was stored.
- Field-level leak paths and object types need an engine-side walker over `sharedCatalogReferences`; the dashboard cannot invent them.
- If the bundle hash or the current catalog is not published, the binding card keeps an honest unavailable state.
