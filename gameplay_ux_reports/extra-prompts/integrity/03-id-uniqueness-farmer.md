# Id uniqueness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/03-id-uniqueness-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, at the level of "we can see a collision", not "we can prove ids are never reused". The Records tab now has an `IdentityRegistryCard`-style `RegistryCard` and a dedicated "Duplicate ids" card (`src/_astro/src/components/game/integrity-desk.tsx:809-838,1841-1860`), and `probeFindings` pins a "One id, several owners" finding from `dedupeWarnings` (`src/_astro/src/game/integrity-plan.ts:673-682`). The outcome banner surfaces call-id conflicts with both fingerprints (`src/_astro/src/components/game/outcome-banner.tsx:353-375`). But the desk itself states that active, retired and minted counts are **not published** by the run store (`integrity-desk.tsx:822-825`); there is no 14-of-14 collection check, no per-tick check with a "not checked" state, no pivot timeline, no sell/buy id-consequence preview, no notice freshness stamp, and no export. The current surface therefore proves a *detection* story, not the uniqueness guarantee the prompt asks the player to trust.

## What the prompt asks for

- Twelve id collections plus machine and operator ids, each with a uniqueness promise.
- Registry rows with active, retired and minted counts and a "last minted" id.
- Sell retires ids without freeing them; re-buy mints new ids even when array length returns to its old size.
- Notices minted after a pivot still receive fresh ids.
- A cross-collection check naming how many collections were checked ("14 of 14").
- A per-tick check with a "not checked" third state, never a pass by default.
- A pivot timeline with counts before/after and the ids minted between.
- A collision card naming both owners and both collections, pinned as a red finding.
- Sell/buy dialogs stating id consequences before commitment; a receipt naming the minted range after.
- Ids monospace and copyable but one layer down behind display names.
- Keyboard table, icon + word states, wrapped fingerprints, 44 px targets and axe-clean at 360 px.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen` Integrity desk; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Registry with collection rows and counts | partial | partial | no | `src/_astro/src/components/game/integrity-desk.tsx:809-838` shows visible records and kinds only |
| Active / retired / minted counts | no | no | no | Explicitly "not published" at `src/_astro/src/components/game/integrity-desk.tsx:822-825` |
| Duplicate-id detection across kinds | partial | partial | partial | `src/_astro/src/components/game/integrity-desk.tsx:1841-1859`; `src/_astro/src/game/integrity-plan.ts:673-682` |
| Collision card with both owners | partial | no | partial | Warning string only (`integrity-desk.tsx:1850-1856`); fingerprints in `src/_astro/src/components/game/outcome-banner.tsx:364-375` |
| Cross-collection check with "n of 14" count | no | no | no | No such control in the Integrity desk (`integrity-desk.tsx:1916-1918` has only the Lens library tab) |
| Per-tick check and "not checked" state | no | no | no | No tick-check surface; `PROBE_FAMILIES` has no tick member (`src/_astro/src/game/integrity-plan.ts:347-378`) |
| Pivot timeline (sell → re-buy) | no | no | no | No timeline component; `src/_astro/src/islands/RunDetail.tsx:592-670` is a run timeline, not an id timeline |
| Sell/buy id-consequence preview | no | no | no | Generic preview `src/_astro/src/components/game/action-dialog.tsx:484-555` has no id-consequence lines |
| Receipt naming minted id range | no | no | no | Generic receipt `src/_astro/src/components/game/outcome-banner.tsx:596-615`; no minted-range block |
| Notice freshness after pivot | no | no | no | No notice-id projection in the frontend |
| Call-id conflict with both fingerprints | partial | partial | partial | `src/_astro/src/components/game/outcome-banner.tsx:353-375`; `src/_astro/src/game/integrity-plan.ts:406-423` |
| Uniqueness badge stating collections checked | no | no | no | `PROBE_CHIP` has held/clear/untried/not-published only (`integrity-desk.tsx:840-848`) |
| Missing check shown as "not checked" | no | no | no | `probeStatus` defaults to untried/not-published (`src/_astro/src/game/integrity-plan.ts:380`); no tick-level third state |
| Export id evidence | no | no | no | "Report" copies a finding to clipboard (`integrity-desk.tsx:1298-1304`); no pivot/id-set export |
| Ids monospace and copyable, display name first | partial | partial | no | Chips lead with `kind: id` (`integrity-desk.tsx:153,1751`); "Copy id" at `:1755-1765` |

## Gaps

- **The registry publishes no counts.** `RegistryCard` shows `{records.length} visible records` and `{kinds.size} kinds`, then says "Active, retired and minted identity counts are not published by the run store" (`src/_astro/src/components/game/integrity-desk.tsx:817-825`). The prompt's first-success — counts returning to their old size with minted total higher — cannot be shown.
- **No 14-of-14 check.** There is no cross-collection control and no count of collections checked; `PROBE_FAMILIES` lists dry-run, replay, alias, phase-lock, batch and gate (`src/_astro/src/game/integrity-plan.ts:347-378`). A `clear` status chip (`integrity-desk.tsx:844-845`) would imply a pass the engine does not publish.
- **No per-tick check.** No tick picker, no "collections checked: n of 14" strip, and no "not checked" third state. `probeStatus` returns `untried` or `not-published` (`integrity-plan.ts:380`) at the family level, not the tick level.
- **No pivot timeline or notice path.** The Records tab shows selected record, related records and id mentions (`integrity-desk.tsx:1740-1813`); it never narrates a sell/re-buy pivot or a fresh notice id.
- **No id-consequence previews.** The action dialog's preview stage shows state digests and changed sections (`src/_astro/src/components/game/action-dialog.tsx:484-555`), not "3 ids retired and kept" or "3 new ids will be minted".
- **Collision is a warning string, not a card.** The "Duplicate ids" card prints a `dedupeWarnings` string with a `duplicate` badge (`integrity-desk.tsx:1841-1859`); it does not name both owners and collections in labelled fields, and it is not pinned like the red finding the prompt wants.
- **Raw ids lead the interface.** Record chips are `{kind}: {id}` (`integrity-desk.tsx:153,1750-1754`) and the selected record header shows `selected.id` in mono before its label (`:1751-1753`).
- **No export.** The report action copies text to the clipboard (`integrity-desk.tsx:1298-1304`); there is no pivot timeline plus per-tick id-set export.

## Proposed UX

- **Identity Registry (reuse Integrity desk / Records):** a keyboard table of the twelve collections plus machine and operator ids, with active, retired, minted total, highest/last minted id and a uniqueness badge that states "14 of 14 collections checked". Unpublished counts show "not published", never blank or zero.
- **Sell and re-buy dialogs (reuse the action dialog's preview → receipt):** the sale ticket says "3 livestock will be removed. Their ids stay retired."; the buy dialog says "3 new ids will be minted. No retired id will be reused." and offers a picker by display name. The receipt names the minted id range, the retired ids kept and the new minted total.
- **Pivot timeline:** sell and re-buy events with counts before/after and the ids minted between, opened from a registry row with Enter and closed with Escape back to the row.
- **Collision card (reuse FindingsCard):** a pinned red card naming both owners, both collections and the day; "Report" copies it, "Acknowledge" writes a journal line. Reuse the fingerprint comparison already in `src/_astro/src/components/game/outcome-banner.tsx:364-375`.
- **Per-tick strip:** day picker bounded to the season, "collections checked: 14 of 14" before running, and three visible states — pass, duplicates found, not checked. A tick that did not run is never a green badge.
- **Notice card:** a fresh-id stamp and dedupe result after any pivot, with the base notice in words.
- **Export:** a pivot timeline plus per-tick id sets as copyable text.
- **AI cockpit:** brief job rows for minted ids and any duplicate-id rejection, no celebration.

## Data and server needs

- Publish an identity-registry view with per-collection `activeCount`, `retiredCount`, `mintedTotal`, `lastMintedId` and a `collectionsChecked` count; explicit `notPublished` reasons where the run store lacks a field.
- Publish collision records with both owning entity ids/kinds, the day, and the check coverage count used.
- Publish a per-tick verdict: `checked: boolean`, `collectionsChecked`, `duplicates`, and a `notChecked` state when no check ran.
- Publish pivot events (sell/re-buy) with counts before/after and the minted id range, and notice dedupe results.
- Add a probe route on a practice snapshot and an export route; the UI must never mint or infer an id.
- Privacy: none; ids remain one layer down behind display names as the prompt requires.

## Accessibility

- Ids are monospace, grouped and copyable; the display name is always shown beside the raw id.
- The registry is a keyboard table; Enter opens a collection or the collision card, Escape returns focus to the row.
- Uniqueness state is icon + word, never colour alone; "retired" and "new" have distinct labels.
- Reduced motion: the pivot timeline updates without sliding; sound is opt-in.
- Plain words — "sold", "bought", "reused" — come before collection names.
- At 360 px the registry table collapses to per-collection cards with labelled counts and no horizontal overflow; Check all and Export are 44 px targets; axe reports no serious/critical violations, and the uniqueness badge's name includes "14 of 14 collections checked", matching visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows each animal or machine is a distinct object with an id.
- **Likely misconception:** selling an animal frees its id for the next purchase. The registry's retired list and the buy dialog's promise are the correction — both currently missing.
- **First success:** selling one animal, buying one back, and seeing a different id.
- **Teaching order:** registry → sell pivot → re-buy pivot → notice path → cross-collection check.
- **Safe practice:** the probe runs on a practice snapshot; the live farm's ids are never reused to prove a point.

## Usability risks

- **A reused id looks like the old animal** — prevention: "new" tag and retired list; recovery: open the pivot timeline.
- **Equal counts hide a collision** — prevention: compare ids, not lengths; recovery: the collision card.
- **A notice collides after a pivot** — prevention: fresh-id stamp on every notice; recovery: the notice drawer.
- **Trust risk: a green uniqueness badge that only checks one collection** — prevention: show "collections checked: 14 of 14"; recovery: run the full check.
- **A missing check read as a pass** — prevention: "not checked" is a third state; recovery: run the tick check for that day.
- **A disabled re-buy with an invisible reason** — prevention: keep the control visible with "id still referenced by a pledge"; recovery: release the reference or pick another pen.
- **An id shown as decoration** — prevention: display name first, id one layer down; recovery: the pivot timeline explains each minted id.

## Emotional experience and pacing

- **Before:** curiosity — the pivot is a small experiment.
- **During:** careful comparison as counts shrink and grow again.
- **After:** confidence when every new id is genuinely new.
- **Peak and ending:** the peak is the re-buy that mints a fresh id; the ending is an exported registry with no collisions. Decision surfaces (the sale and buy dialogs) stay at level 1; a clean pivot is an earned level 2 beat.

## Juice and feedback moments

- **New id minted** (level 1): the id appears with a small "new" tag; reduced motion: instant; sound: none.
- **Pivot completes clean** (level 2, earned): the timeline row closes with before and after counts; reduced motion: static row; sound: one soft confirmation, opt-in.
- **Collision found** (level 2): the amber/red card holds both owners; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should students see raw ids, or only names with ids one layer down?
- How many collections before the registry needs grouping or search?
- Should retired ids remain visible for the whole season, or only in the pivot evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Sell then re-buy mints new ids and never reuses a retired one.
- [ ] The cross-check covers all twelve collections plus machine and operator ids.
- [ ] A collision names both owners and both collections.
- [ ] A tick where the check did not run is shown as "not checked", never "passed".
- [ ] No raw collection key or JSON appears on the registry; ids are monospace and always paired with a display name.
- [ ] The uniqueness badge states how many collections were checked.
- [ ] The sell and buy dialogs state the id consequences before commitment, and the registry receipt names the minted id range after.
- [ ] The registry works at 360 px without horizontal overflow and the collision card returns focus to its row.
- [ ] A test names the pivot rule: sell then re-buy mints new ids and no retired id is reused.

## Core dependencies (out of scope)

- Id minting and uniqueness across collections are engine authority (`src/farmbench`); the UI displays the sets and the verdict.
- Notice deduplication is engine-owned; the notice card shows its result rather than computing a new id.
- The registry counts, per-tick verdict and export need server publication; until then the UI keeps honest "not published" states (`src/_astro/src/game/format.ts:57-58`).
- If the engine does not expose a collection, the registry shows "not available" instead of an empty row that looks unique.
