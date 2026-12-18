# Catalog reference ban - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/09-catalog-reference-ban-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The run-evidence Records tab publishes both sides of a catalog binding — "Run catalog" and "Current catalog" hashes with a `bound`/`mismatch` badge (`src/_astro/src/islands/RunDetail.tsx:897-926`; `src/_elysia/app/src/protocol.ts:833-837`) — and the manifest card shows a single `catalogHash` (`RunDetail.tsx:356-384`). That is enough for a player to *see* a mismatch, which is the trust core of the prompt. But there is no Catalog Binding desk, no id-versus-definition two-column row, no bundle chip with an id count, no practice catalog edit repeating "affects new runs only", no reference-leak probe naming a field path, no reload compare of stored id sets, and no binding export. Release evidence even states that the assembled evidence bundle is not stored with the run (`src/_astro/src/game/release-evidence.ts:120-126`). The current surface proves hash comparison, not "stored state holds ids, never objects".

## What the prompt asks for

- A Catalog Binding card with bundle hash, saved day, id count and a "pinned" badge.
- An id row showing the copied id and the resolved definition as two labelled columns.
- A run header bundle chip ("Saved with catalog bundle #ab12 — 3 stored ids").
- A practice catalog edit whose preview says "saved runs keep their stored ids" and whose receipt says "new runs only".
- A catalog diff with field, old value, new value and "affects new runs only".
- A leak probe flagging a state field that holds a live catalog object, with field path and object type.
- A reload compare listing added, removed and unchanged ids with counts summing to the stored total.
- An honest "unavailable" state for a missing hash, never "matches".
- A binding report export and a keyboard table with a copyable full hash.
- 360 px stacked id-vs-definition rows, 44 px Copy target, icon + word pinned/leaked/mismatch states.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run catalog hash and current catalog hash | partial | partial | no | `src/_astro/src/islands/RunDetail.tsx:917-926`; `src/_elysia/app/src/protocol.ts:833-837` |
| Bound / mismatch badge | partial | partial | no | `src/_astro/src/islands/RunDetail.tsx:897-903` |
| Manifest catalog hash shown | partial | partial | no | `src/_astro/src/islands/RunDetail.tsx:377-382`; `src/_elysia/app/src/protocol.ts:219-228` |
| Bundle chip with stored-id count | no | no | no | Summary badges are manifest/archive/result card (`RunDetail.tsx:247-257`); no id count |
| Id vs resolved definition in two columns | no | no | no | No such row in `src/_astro/src/components/game/integrity-desk.tsx` |
| "Affects new runs only" catalog edit | no | no | no | No catalog editor surface in the frontend |
| Reference-leak probe naming field path | no | no | no | `PROBE_FAMILIES` has no leak member (`src/_astro/src/game/integrity-plan.ts:347-378`) |
| Reload compare of stored ids | no | no | no | No compare view; `RunDetail.tsx:930-966` compares snapshots, not ids |
| Missing hash shown as "unavailable" | partial | partial | no | `src/_astro/src/game/format.ts:57-58`; no hash-specific unavailable state on the binding |
| Stored ids never objects (verdict) | no | no | no | No no-reference verdict is projected to the UI |
| Evidence-bundle stored with the run | no | no | no | `src/_astro/src/game/release-evidence.ts:120-126` says the bundle is not stored; only five run-record rows are available |
| Binding report export | no | no | no | "Report" copies a finding (`integrity-desk.tsx:1298-1304`); no binding table export |
| Schema-version context beside binding | partial | partial | no | `src/_astro/src/islands/RunDetail.tsx:887-912` |
| Copyable full hash with short form | partial | partial | no | `shortHash` in `src/_astro/src/components/game/outcome-banner.tsx:402-404`; full hash in manifest rows (`RunDetail.tsx:382`) |

## Gaps

- **No Catalog Binding desk.** The Integrity desk has Boundaries, Records, Money and Lens library tabs (`src/_astro/src/components/game/integrity-desk.tsx:1345-1351`); none shows a binding card, id count or pinned badge. The hash comparison lives only in the run-evidence Records tab (`src/_astro/src/islands/RunDetail.tsx:881-968`).
- **No id-versus-definition row.** `RunIntegrityView.catalogBinding` carries only `runCatalogHash`, `currentCatalogHash` and `matches` (`src/_elysia/app/src/protocol.ts:833-837`); there is no stored-id list or resolved definition, so the prompt's central two-column teaching device is absent.
- **Hash mismatch is a badge, not a diff.** The badge at `RunDetail.tsx:897-903` flips colour on `matches` but never names a field, old value or new value, and never says "affects new runs only".
- **No leak probe.** `PROBE_FAMILIES` (`src/_astro/src/game/integrity-plan.ts:347-378`) and the "Try it" drawer (`integrity-desk.tsx:1926-1950`) have no reference-leak family; a held catalog object cannot be flagged with a field path.
- **No reload compare of id sets.** The committed-snapshot table (`RunDetail.tsx:930-966`) shows hashes, not added/removed/unchanged ids with counts that sum to a total.
- **The bundle itself is not stored.** `release-evidence.ts:120-126` records that "the assembled evidence bundle is not stored with the run; only the five run-record rows are available" — a hard constraint the UI must state rather than design around.
- **Raw hashes lead the evidence rows.** "Run catalog" and "Current catalog" are printed as mono values (`RunDetail.tsx:917-926`) with no short/long disclosure or display name paired first.
- **No export.** The only copy action is the finding clipboard write (`integrity-desk.tsx:1298-1304`).

## Proposed UX

- **Catalog Binding card (reuse Integrity desk):** bundle hash (short labelled, full one layer down, Copy), saved day, stored-id count and a pinned badge. A bundle chip in the run header says "Saved with bundle #ab12 — 3 stored ids".
- **Id row:** a keyboard table with two labelled columns — "Stored id in state" and "Definition resolved today" — plus catalog source and whether it still resolves. A held object is never displayed as a stored id; it appears as a leak card with field path and object type.
- **Practice catalog editor:** a preview naming the entry, old and new values, repeating "saved runs keep their stored ids"; a receipt saying "Saved run unchanged — bundle #ab12 — 3 stored ids" with a link back to the id table. No edit touches a saved run.
- **Catalog diff:** field, old value, new value and "affects new runs only" when the run is pinned; a mismatch is a worded finding with both hashes, not a colour.
- **Reload compare:** stored id sets before and after with added, removed and unchanged counts summing to the stored total.
- **Export:** a binding report (run, bundle, id table, verdict) as copyable text.
- **AI cockpit:** brief job rows for tools that copy catalog data, showing the stored id; no celebration.

## Data and server needs

- Publish a binding card with `bundleHashShort`, `bundleHashFull`, `savedDay`, `storedIdCount`, `pinned`, and an `unavailable` reason when a hash is missing.
- Publish stored-id rows with `collection`, `storedId`, `resolvedDefinition` (read-only), `catalogSource` and `stillResolves`, plus a no-reference guard verdict naming `fieldPath` and `objectType` when a leak is found.
- Add a practice catalog-edit route and reload-compare route; the UI must never resolve or rewrite an id itself.
- Reuse `RunIntegrityView.catalogBinding` (`src/_elysia/app/src/protocol.ts:833-837`) as the single source of truth; do not introduce a second "current bundle" computation.
- Respect the published limitation in `src/_astro/src/game/release-evidence.ts:120-126`: if no bundle is stored, say so rather than implying one exists.
- Privacy: none; ids stay behind display names in the first layer.

## Accessibility

- Hashes are monospace, grouped and copyable; the short form is shown first and labelled "short". Ids and names are distinguished by label, not just styling.
- The binding table is keyboard navigable; the leak card is reachable from its row; Enter opens a row and Escape closes it, returning focus to the bundle chip.
- Pinned, leaked and mismatch states are icon + word, never colour alone.
- Reduced motion: the diff appears without sliding; sound is opt-in.
- At 360 px the id-versus-definition row stacks into two labelled lines with no horizontal scroll; Copy is a 44 px target whose accessible name includes the id it copies; axe is clean.

## Player mental model and learnability

- **Prerequisites:** the student knows a catalog defines items and state records what the farm owns.
- **Likely misconception:** editing the catalog changes my saved farm. The diff card's "affects new runs only" is the correction; today only a bound/mismatch badge exists (`RunDetail.tsx:897-903`).
- **First success:** editing a practice price and seeing the saved run unchanged.
- **Teaching order:** binding → id versus definition → catalog edit → reload compare → leak probe.
- **Safe practice:** the edit and leak probe run on a practice catalog and a practice run.

## Usability risks

- **A catalog edit silently changes an old run** — prevention: the bundle chip and diff; recovery: file the finding.
- **An id is mistaken for its definition** — prevention: two labelled columns; recovery: open the row.
- **A reload embeds objects** — prevention: the reload compare; recovery: the leak card.
- **Trust risk: a bundle hash that does not match the run** — prevention: saved and current hashes shown together (already done at `RunDetail.tsx:917-926`); recovery: report the mismatch.
- **The truncated hash is read as the full bundle id** — prevention: label the short form and Copy the full hash (`outcome-banner.tsx:402-404` already has a short-hash helper); recovery: expand the row to see both.
- **The binding table traps the player on a phone** — prevention: Escape closes the row and focus returns to the chip; recovery: the table also reads as stacked cards at 360 px.

## Emotional experience and pacing

- **Before:** curious — catalogs are meant to be shared.
- **During:** careful comparison of id, definition and bundle; decision surfaces stay at level 1.
- **After:** secure when the edit does not touch the run.
- **Peak and ending:** the peak is the catalog edit leaving the saved run identical; the ending is a binding report you would trust.

## Juice and feedback moments

- **Binding verified** (level 1): the chip shows both hashes matching; reduced motion: instant; sound: none.
- **Catalog edit does not affect the run** (level 2): the diff card stays on "new runs only"; reduced motion: static; sound: none.
- **Leak found** (level 2): an amber card with the field path; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should students ever edit the catalog, or only the operator?
- How much of a hash is useful to show?
- Should a run pin its bundle forever, or follow a catalog update by choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Stored state shows catalog ids, never object references.
- [ ] A catalog edit between sessions does not change a saved run's stored ids or behavior.
- [ ] The run header shows the bundle it was saved against.
- [ ] A held reference is shown as a leak with the field named.
- [ ] An unavailable hash says "unavailable", never "matches".
- [ ] The id row shows the stored id and the resolved definition as two labelled columns, never one merged value.
- [ ] The bundle chip names the saved bundle and the current bundle together; a mismatch is a worded finding, not a colour.
- [ ] The reload compare lists added, removed and unchanged ids with counts that sum to the stored total.
- [ ] The leak card names the field path and the object type, and a held reference is never displayed as a stored id.
- [ ] A test would fail if editing a catalog entry changed a saved run's stored id set.

## Core dependencies (out of scope)

- Catalog loading and hashing, and the no-reference guard, are engine authority (`src/farmbench`); the UI displays the binding and the guard verdict.
- Serialization and reload of state belong to the engine; the compare view only shows what was stored.
- The binding card, id rows, leak probe and report need server publication; today only two hashes and a boolean are projected (`src/_elysia/app/src/protocol.ts:833-837`).
- If a bundle hash is not published, the binding card keeps an honest unavailable state.
