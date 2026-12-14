# Id-uniqueness - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/03-id-uniqueness-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Integrity desk already runs a cross-kind duplicate-id sweep over the projected records (`integrity-desk.tsx:316-334`, `integrity-plan.ts:329-344`) and the engine mints branded ids with sequence helpers (`core/ids.ts:82-124`), but there is no Identity Registry with active/retired/minted counts, no pivot timeline, no collision card naming both owners, and no per-tick evidence.

## What the prompt asks for

- A registry of the twelve id collections plus machine and operator ids, each with active, retired and minted counts and a "last minted" id.
- Retirement made explicit: selling frees an array slot but never frees an id.
- A re-buy that mints new ids even when the array length returns to its old size, tagged "new".
- A notice minted after a pivot still receiving a fresh id.
- A cross-collection check that compares ids, not collection lengths.
- A seeded year with a sell/re-buy pivot showing no recycled id at any validated tick.
- Collisions naming the shared id, both collections, both owners and the day.
- A per-tick strip where a tick that did not run reads "not checked", never "passed", plus an export.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Registry with active/retired/minted counts | no | no | no | The only id surface is the duplicate list (`integrity-desk.tsx:316-334`); no count, retired or minted field exists |
| Cross-collection uniqueness check | partial | no | no | `dedupeWarnings` flags one id under two record kinds (`integrity-plan.ts:330-344`) over `context.records` (`protocol.ts:1208`), a bounded list |
| Collision card with both owners and day | partial | no | no | The card prints one warning string per id (`integrity-desk.tsx:324-331`); no owners, no day, no next action |
| Retirement visible after a sale | no | no | no | Sell entries exist (`animals-desk.tsx:539`, `action-catalog.ts:527-531`) but no receipt says ids stay retired |
| "New id" promise on re-buy | no | no | no | Buy forms (`action-catalog.ts:208-215`, `:411-415`) show no id preview or "new" tag |
| Notice freshness after a pivot | no | no | no | Notices are skipped by the record projection (`records.ts:17-30`); inbox rows carry tool/code/text, not a notice id (`protocol.ts:1179-1189`) |
| Per-tick check strip | no | no | no | No tick-check action or projection exists in `action-catalog.ts` or `protocol.ts` |
| Seeded pivot evidence and export | no | no | no | Run artifacts expose manifest and replay (`RunDetail.tsx:130-286`) but no id evidence |
| Monospace, copyable id with display name | yes | partial | no | `font-mono` id, kind badge and "Copy id" (`integrity-desk.tsx:596-611`) |
| Id mentions across surfaces | partial | no | no | "Id mentions" searches inbox, alert and deadline text (`integrity-desk.tsx:629-645`) |
| Empty state | partial | no | no | "No duplicate ids across record kinds." (`integrity-desk.tsx:320-322`) is a pass message, not a first-mint invitation |
| Unavailable collection shown as "unavailable" | no | no | no | A missing collection and a clean collection both render as nothing |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The duplicate card is a pass/fail line over a page of records, not a registry: it has no collection identity, no counts and no high-water id (`integrity-desk.tsx:316-334`).
- `collectEntityRecords` keeps only the first record per `${kind}:${id}` (`records.ts:201-204`) and caps at 800 records (`records.ts:12`), so a same-collection duplicate is collapsed before `dedupeWarnings` can see it (`integrity-plan.ts:330-344`).
- No retired ids are observable: the record walk sees live objects only (`records.ts:178-227`), and a sold herd simply leaves `state.livestock`.
- No pivot concept: a purchase mints `createId('herd', nextSequenceNumber('herd', state.livestock))` (`registry-livestock-sales.ts:2235`) with no paired UI event, and no sale receipt records the retired id.
- The notice id is never displayed. Notice dedup is engine-owned (`invariants-notice-dedup.ts:22-58`), but the inbox entry view has no notice-id field (`protocol.ts:1179-1189`).
- The work-order high-water mark is persisted and invariant-checked (`state/types.ts:407-408`, `invariants.ts:1311-1313`), yet no dashboard surface shows a sequence or a minted id.
- There is no per-tick verdict, so the "not checked" state the prompt insists on has nowhere to live.
- There is no export and no collision drawer.
- Trust trap: a green-looking "No duplicate ids" line can be read as proof of uniqueness when it only covers the loaded record page.

## Proposed UX

- **Identity Registry card** at the top of the Integrity desk: one row per collection with a prefix glyph, active, retired, minted total, highest id and an icon-plus-word badge (unique / collision / not checked). The header reads "Collections checked: 14 of 14" and a "Last minted" chip shows the newest id with its collection.
- **Collection drawer** opened from a row: the active ids (bounded and searchable), the retired ids with retirement day and reason, and the mint sequence, ids monospace and copyable with the display name beside them.
- **Pivot timeline**: one row per sell or re-buy with counts before and after and the ids minted in between - "Sold 3 livestock (H-011 to H-013 retired) → Bought 3 (H-018 to H-020, new)".
- **Collision card**: the shared id, both collections, both owners (kind plus label) and the day it first appeared, with "File a finding". It is pinned, never a toast.
- **Notice card**: notice id, its event-key base, and the dedup verdict after a pivot ("fresh id" or "reused - finding").
- **Per-tick strip**: day, collections checked ("14 of 14"), duplicates found, and an explicit "not checked" chip for any day without a result.
- **Sell/buy consequence copy**: the sale ticket says "3 livestock will be removed. Their ids stay retired."; the buy dialog says "3 new ids will be minted; no retired id will be reused."
- **Primary flow:** open the registry → sell a group and a machine → read the retired list → re-buy → watch active counts return while minted rises → run the cross-check → open the pivot timeline → export.
- **Empty state**: "No ids minted yet. Your first animal or machine will start the registry."

## Data and server needs

- Add a typed `IdentityRegistryView` to `DeskViews` (`protocol.ts:931-956`) instead of another `unknown` slice: `{ collections: { name, prefix, active, retired, mintedTotal, highestId, lastMintedId, checked, collisions }[], checkedCollections, totalCollections, pivots: { day, kind, idsRetired, idsMinted }[], collisions: { id, kinds, owners, firstSeenDay }[], tickChecks: { day, checked, duplicates }[] }`.
- Retired ids and mint high-water marks must be persisted per collection. Today `nextSequenceNumber` reads only live arrays (`core/ids.ts:111-124`), so a sold highest herd could be re-minted (`registry-livestock-sales.ts:2235`); the registry needs a persisted sequence like `workOrderIdSequence` (`state/types.ts:407-408`) for every prefixed kind.
- Publish the existing engine authority rather than recomputing: `ID_PREFIXES` and `idSequence` (`core/ids.ts:5-18`, `:107-109`), the load-time uniqueness sweep (`invariants.ts:1261`, `:1414`) and the notice dedup report (`invariants-notice-dedup.ts:22-58`).
- The record projection must stop collapsing same-kind duplicates for this view, or the registry must read collections directly (`records.ts:201-204`).
- `EntityRecordView.links` already carries referenced ids (`protocol.ts:642-643`); a retired id still referenced by another record can be derived from it without a new engine call.
- Ids are not RNG seeds, so `redactSeeds` (`observation.ts:72-90`) leaves them intact; an export can reuse the run artifact routes (`routes/runs.ts`) or download the projected table.
- If the engine does not publish a collection, send `null` and render "not available", never an empty unique row.

## Accessibility

- Ids are monospace, grouped and copyable, and the display name is always shown beside the raw id (`integrity-desk.tsx:596-611` pattern).
- The registry is a real table with a caption and scoped headers (pattern at `integrity-desk.tsx:344-366`); Enter opens a row, Escape returns to it.
- Uniqueness state is icon + word, never colour alone; "retired" and "new" are distinct words, not a strikethrough.
- Counts use tabular figures and right alignment; the "14 of 14" summary is part of the table's accessible name.
- Reduced motion: the pivot row swaps without sliding; sound is opt-in and never the only channel.
- Plain words - "sold", "bought", "reused" - come before collection names.

## Player mental model and learnability

- **Prerequisites:** the student knows each animal or machine is a distinct object with an id.
- **Likely misconception:** selling an animal frees its id for the next purchase. The retired list and the re-buy promise contradict that directly.
- **First success:** selling one animal, buying one back, and seeing a different id tagged "new".
- **Teaching order:** registry → sell pivot → re-buy pivot → notice path → cross-collection check.
- **Safe practice:** the pivot experiment runs on a practice run (`PlayScreen.tsx:400-403`, labelled "Practice, unranked" at `:466-467`); the live farm's ids are never reused to prove a point.

## Usability risks

- **A reused id looks like the old animal** - prevention: the "new" tag and the retired list beside the active one; recovery: open the pivot timeline.
- **Equal counts hide a collision** - prevention: the cross-check compares ids, not lengths; recovery: the collision card.
- **A notice collides after a pivot** - prevention: a fresh-id stamp on every notice; recovery: the notice drawer.
- **Trust risk: a green uniqueness badge that checks one collection** - prevention: "collections checked: 14 of 14"; recovery: run the full check and mark unchecked collections "not checked".

## Emotional experience and pacing

- **Before:** curiosity - the pivot is a small experiment.
- **During:** careful comparison as counts shrink and grow again.
- **After:** confidence when every new id is genuinely new.
- **Peak and ending:** the peak is the re-buy that mints a fresh id; the ending is an exported registry with no collisions. Remove the quiet suspicion that a sold animal came back.

## Juice and feedback moments

- **New id minted** (level 1): the id appears with a small "new" tag; reduced motion: instant; sound: none.
- **Pivot completes clean** (level 2): the timeline row closes with before and after counts; reduced motion: static row; sound: one soft confirmation, opt-in.
- **Collision found** (level 2): the amber card holds both owners and stays pinned; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should students see raw ids, or only names with ids one layer down?
- How many collections before the registry needs grouping or search?
- Should retired ids remain visible for the whole season, or only in the pivot evidence?
- Is a cross-kind collision the common failure, or do same-collection duplicates matter more in practice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Sell then re-buy mints new ids and never reuses a retired one.
- [ ] The cross-check covers all twelve collections plus machine and operator ids.
- [ ] A collision names both owners and both collections.
- [ ] A tick where the check did not run is shown as "not checked", never "passed".
- [ ] Same-collection duplicates are not collapsed before the check sees them.

## Core dependencies (out of scope)

- Id minting, sequence allocation and uniqueness across collections are engine authority (`core/ids.ts`, `invariants.ts`); the UI displays the sets and the verdict.
- Notice deduplication is engine-owned (`invariants-notice-dedup.ts`); the notice card shows its result rather than computing a new id.
- Persisted retired-id history and per-tick check results need store support the dashboard does not have today.
- If the engine does not expose a collection, the registry shows "not available" instead of an empty row that looks unique.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The duplicate card is a pass/fail line over a page of records, not a registry: it has no collection identity, no counts and no high-water id (`integrity-desk.tsx:316-334`).
  - `collectEntityRecords` keeps only the first record per `${kind}:${id}` (`records.ts:201-204`) and caps at 800 records (`records.ts:12`), so a same-collection duplicate is collapsed before `dedupeWarnings` can see it (`integrity-plan.ts:330-344`).
  - No retired ids are observable: the record walk sees live objects only (`records.ts:178-227`), and a sold herd simply leaves `state.livestock`.
  - No pivot concept: a purchase mints `createId('herd', nextSequenceNumber('herd', state.livestock))` (`registry-livestock-sales.ts:2235`) with no paired UI event, and no sale receipt records the retired id.
  - The notice id is never displayed. Notice dedup is engine-owned (`invariants-notice-dedup.ts:22-58`), but the inbox entry view has no notice-id field (`protocol.ts:1179-1189`).
  - The work-order high-water mark is persisted and invariant-checked (`state/types.ts:407-408`, `invariants.ts:1311-1313`), yet no dashboard surface shows a sequence or a minted id.
  - There is no per-tick verdict, so the "not checked" state the prompt insists on has nowhere to live.
  - There is no export and no collision drawer.
  - Trust trap: a green-looking "No duplicate ids" line can be read as proof of uniqueness when it only covers the loaded record page.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
