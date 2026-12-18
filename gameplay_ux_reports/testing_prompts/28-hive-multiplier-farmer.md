# Hive-multiplier farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/28-hive-multiplier-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with the gate visible and the ledger absent. The Apiary desk shows each hive's health, a state-derived `split ready` chip and the engine's split blockers verbatim in the detail panel (`src/_astro/src/game/apiary-plan.ts:301,390-401`; `src/_astro/src/components/game/apiary-desk.tsx:221-253,349-357`), and the high-water id allocation is a real persisted engine rule. But the colony id is the primary card label (`src/_astro/src/components/game/apiary-desk.tsx:221,329`) — exactly what the acceptance criteria forbid — there is no split dialog with a gate line and next id, no id ledger, no winter loss recap, and the split is one select option in a generic `manage_bees` form whose `colonyId` is optional (`src/_astro/src/game/action-fields.ts:415,876-878`). The apiary slice itself is typed `unknown` in the server projection (`src/_elysia/app/src/protocol.ts:2742`), so a ledger cannot be built from published fields.

## What the prompt asks for

- A split is refused when the source colony is below the health threshold or under treatment withdrawal.
- The recovery window prevents an immediate second split of the same colony.
- An allocated colony id is never reused or lowered, even after a winter loss.
- The split-ready badge is derived from persisted colony state, not a caller flag.
- A hive with no real colony earns no pollination fee and no honey lot.
- The refusal names the health, withdrawal or recovery days, and the ledger shows the next id.
- The split dialog shows health against the threshold, withdrawal, recovery days and the id the new hive would receive, plus the high-water mark before and after.
- A successful split ends in a receipt with the new id, the health carried and the recovery date.
- A refusal ends in a card naming the failed gate and what would clear it.
- Colony ids appear only as read-only text in the ledger and receipt, never as an input or a primary card label.

## Current UX support

Legend: yes = the surface exists and reads the engine value; partial = reachable but incomplete, generic or only after the fact; no = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Split gate refuses unhealthy or withdrawn source | partial | partial | partial | Blockers listed in hive detail `src/_astro/src/components/game/apiary-desk.tsx:349-357`; split is a select option `src/_astro/src/game/action-fields.ts:415,876-878` |
| Recovery window prevents a second split | partial | partial | partial | Withdrawal/hold days in blockers `src/_astro/src/game/apiary-plan.ts:372-377`; no explicit recovery date rendered |
| Ids only move forward | no | no | no | High-water is engine state; no component displays it; apiary slice is `unknown` `src/_elysia/app/src/protocol.ts:2742` |
| Readiness is state-derived | yes | partial | partial | `splitReady` from the observation `src/_astro/src/game/apiary-plan.ts:301`; chip `src/_astro/src/components/game/apiary-desk.tsx:228` |
| No phantom hive value | partial | no | no | Pollination rows exist per hive `src/_astro/src/game/apiary-plan.ts:517,621`; no "empty hives do not count" note and no honey lot card |
| Refusal teaches with numbers and next id | partial | partial | partial | Health and withdrawal numbers in blockers `src/_astro/src/game/apiary-plan.ts:390-401`; next id not shown anywhere |
| Split deal block before Confirm | no | partial | no | Generic dialog; no colony deal block; `colonyId` optional in the split form `src/_astro/src/game/action-fields.ts:415` |
| Receipt with new id and recovery date | partial | partial | partial | Generic receipt with outcome and money details; no apiary-specific rows `src/_astro/src/components/game/outcome-banner.tsx:283-336` |
| Colony id ledger | no | no | no | No component lists issued ids beside the high-water mark |
| Winter loss recap | partial | no | no | `springSurvivors` parsed `src/_astro/src/game/apiary-plan.ts:314-316`; winter risk chip `src/_astro/src/components/game/apiary-desk.tsx:223-225`; no recap |
| Empty state | partial | partial | partial | Apiary tabs render an empty state; not the prompt's "buy a colony" state |

## Gaps

- **The colony id is the primary label.** `HiveCard` renders `{hive.colonyId}` in `font-mono font-semibold` (`src/_astro/src/components/game/apiary-desk.tsx:221`) and `HiveDetail` heads with `Hive {hive.colonyId}` (`:329`), violating the acceptance criterion that hives be chosen by name and health.
- **No split dialog.** Splitting is `action: 'split'` in a `manage_bees` select whose `colonyId` is optional (`src/_astro/src/game/action-fields.ts:415,876-878`); a player can split the wrong colony by leaving it blank. `QuickActions` passes `colonyId` as a prefill (`src/_astro/src/components/game/apiary-desk.tsx:276-305`) but there is no health-vs-threshold row, next id or recovery date.
- **The gate is shown after selection.** Blockers appear in the detail panel (`src/_astro/src/components/game/apiary-desk.tsx:349-357`), not before confirm; the threshold itself is not presented as "68% / 50% minimum".
- **The high-water mark and ledger are absent.** The apiary slice is `unknown` (`src/_elysia/app/src/protocol.ts:2742`), so no view can show issued ids beside the mark.
- **No winter loss recap.** `springSurvivors` is parsed (`src/_astro/src/game/apiary-plan.ts:314-316`) but never rendered; only a winter risk chip exists (`src/_astro/src/components/game/apiary-desk.tsx:223-225`).
- **No honey lot card ties a lot to its colony.** Pollination is the only colony-linked value, and it lacks the "empty hives do not count" sentence; the pollination note even says no modelled supply pressure moves prices (`src/_astro/src/game/apiary-plan.ts:559`).
- **No id vocabulary in plain language.** "Split", "high-water mark" and "recovery window" have no glossary entries (candidate copy gap; no verified entry found).
- **Health unknown vs zero.** Health is shown only when `healthPct` is published (`src/_astro/src/components/game/apiary-desk.tsx:240-241`); the field silently disappears rather than reading "health unknown".

## Proposed UX

Reuse the **Apiary desk**, **hive cards**, **action dialog**, **outcome-banner** receipt and **journal**; add a split dialog and an id-ledger card inside the Apiary section, not a new desk.

- **Hive card:** lead with a human hive name and a health band ("Willow hive · Good 68%"), demote the colony id to a small read-only tag, and keep the `split ready` chip (`src/_astro/src/components/game/apiary-desk.tsx:228`). When health is unpublished, render "health unknown", never omit the field or show 0%.
- **Split dialog (new):** required source picker by hive name, health row "68% - above the 50% minimum", withdrawal row with days left (`src/_astro/src/game/apiary-plan.ts:372-377`), recovery row "next split allowed day 214", and a deal block "Colonies 4 → 5 · new id B-007 · high-water 6 → 7" — all before Confirm. Confirm stays disabled with the gate reason while a blocker stands (`src/_astro/src/components/game/apiary-desk.tsx:349-357`).
- **Refusal card:** names the failed gate in words and numbers, keeps the source colony chosen, and offers the recovery action (feed, treat, wait).
- **Receipt:** new colony id as read-only text, health carried, recovery date, and a "view in ledger" link; ids never appear as inputs or primary labels.
- **Colony id ledger (Apiary card):** high-water mark at the top, then every issued id with hive name, status and date — so a reuse would be obvious. Read-only, filterable by hive name, never an id text box.
- **Winter loss recap:** each lost colony with its id and surviving hives, shown after winter close, with a note that ids are not recycled. Use `springSurvivors` (`src/_astro/src/game/apiary-plan.ts:314-316`).
- **Pollination card:** fee rows tied to colonies present, with one line "A hive with no colony earns nothing"; a honey lot card names its colony source.
- **Primary flow:** open Apiary → read hive health and split chip → Split → gate lines → deal block → Confirm → receipt with the new id → ledger shows it above the old mark.
- **Empty state:** "No colonies yet. Buy a colony to start the apiary."

## Data and server needs

- Project the high-water mark and the issued id list into the apiary desk slice (`src/_elysia/app/src/protocol.ts:2742` is `unknown` today).
- Publish the split recovery date and the health threshold beside current health (`src/_astro/src/game/apiary-plan.ts:301,372-377`).
- Return the allocated id and carried health in the split result details so the receipt is engine-true.
- Publish winter losses and survivors per colony (`springSurvivors` exists on the hive row, `src/_astro/src/game/apiary-plan.ts:314-316`).
- Publish the pollination fee per colony and the honey lot's colony source; the current pollination note says no modelled supply pressure (`src/_astro/src/game/apiary-plan.ts:559`).
- Keep the gate result and blockers server-side (`src/_astro/src/game/apiary-plan.ts:390-401`); the UI must never recompute readiness.
- Redaction: ids are read-only text in the ledger and receipt, never inputs or primary labels.

## Accessibility

- Keyboard path: hive grid → split dialog → source picker → Confirm/Cancel; focus returns to the hive card after a refusal.
- Health, withdrawal and recovery are icon plus text plus colour — "Withdrawal · 6 days" — never a red hive alone.
- Ids, percentages and day counts are written plainly; the ledger aligns id, name and date in tabular figures.
- Reduced motion: the new colony card simply appears; no swarm animation is required.
- Plain language: "split" as "starting a new colony from a strong one", "high-water mark" as "the highest id ever used" — add glossary entries.
- At 360 px the hive grid, split dialog and ledger reflow to one column with no horizontal scroll; the ledger's id column never pushes the date off screen.
- The split dialog is keyboard-complete, targets are 44 px, and the refusal card is a live region so a screen reader hears the gate reason without hunting.

## Player mental model and learnability

- **Prerequisites:** a hive holds a colony, colonies can be split, and a weak colony cannot be multiplied.
- **Likely misconception:** that ids are labels you can choose, or that a split creates a hive for free.
- **First success:** a split refused on a weak colony, then a healthy split that produces a new id above the mark.
- **Teaching order:** colony health → split gate → recovery window → id allocation → winter loss → pollination truth.
- **Safe practice:** practice mode with one colony; a refused split costs nothing and leaves the apiary unchanged.

## Usability risks

- **An id is reused after a loss** - prevention: the ledger shows the high-water mark and every issued id; recovery: a duplicate is rejected by the engine invariant.
- **A weak colony is split** - prevention: the gate line shows health against the threshold before Confirm; recovery: the refusal names feed, treat or wait.
- **A phantom hive earns a fee** - prevention: the pollination card counts only colonies present; recovery: the honey lot names its colony.
- **Trust risk: two hives share one id** - prevention: the ledger is read-only and unique; recovery: an apiary invariant card flags it.
- **The split verb acts on the wrong colony** - prevention: a required source picker, never "blank uses the first colony" (`src/_astro/src/game/action-fields.ts:415`); recovery: the refusal keeps the chosen hive.
- **A skipped inspection reads as healthy** - prevention: render "health unknown" instead of a percentage or zero (`src/_astro/src/components/game/apiary-desk.tsx:240-241`); recovery: schedule an inspection from the hive card.

## Emotional experience and pacing

- **Before:** expansion greed — more hives must mean more honey.
- **During:** friction as the gate and the ledger refuse the shortcut.
- **After:** respect for the biology, then satisfaction when a real colony grows.
- **Peak and ending:** the peak is the high-water id revealed after a loss; the ending is a healthy apiary where every hive is a colony. Remove the feeling that ids are arbitrary.

## Juice and feedback moments

- **Split succeeds** (level 3): a new colony card appears with its fresh id and health; reduced motion: static card; sound: a soft buzz, opt-in.
- **Split refused** (level 2): the gate chip settles with the reason — health, withdrawal or recovery; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: an id is reused** (level 3): a static "Finding: a colony id was issued twice" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none — never a reward.

## Open questions

- Should colony ids be visible to players at all, or only the high-water mark?
- Is the high-water mark per apiary or per farm?
- Do we teach the id system as a mechanic, or keep it as background integrity?
- Can the engine publish an id ledger and recovery date without exposing more apiary internals than the current `unknown` slice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The split gate refuses an unhealthy or withdrawn source and says which gate failed.
- [ ] The recovery window and its end date are shown before a second split.
- [ ] The split deal block shows health against the threshold, withdrawal, recovery days, the next id and the high-water mark.
- [ ] The receipt shows the new id, carried health and recovery date.
- [ ] The colony id ledger lists the high-water mark and every issued id.
- [ ] A hive with no colony earns no pollination fee and no honey lot.
- [ ] Colony ids appear only as read-only text; hives are chosen by name and health.
- [ ] Health is a bounded percentage with its threshold, days are whole numbers with a unit, and an unknown value says "health unknown", never 0%.
- [ ] The split dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the hive card.

## Core dependencies (out of scope)

- The split gate, its health threshold and the recovery window are engine authority; the UI only shows blockers derived from the observation.
- Colony id allocation and the persisted high-water mark are engine state.
- Split readiness derived from colony state is engine behavior (`src/_astro/src/game/apiary-plan.ts:301`).
- State invariants that reject duplicate colony ids are engine checks.
- Publishing an id ledger, recovery date and winter losses are server projection changes (`src/_elysia/app/src/protocol.ts:2742`); any unpublished value shows an honest unavailable state instead of a UI estimate.
