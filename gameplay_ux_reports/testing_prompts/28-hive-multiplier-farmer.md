# Hive multiplier - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/28-hive-multiplier-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - `manage_bees` is available as a specialist form, colony records appear in the Animals desk and apiary alerts reach the journal, but there is no hive card, split dialog, colony id ledger or winter loss recap, and the split gate the engine publishes is never shown.

## What the prompt asks for

- The source must be healthy: a split is refused below the health threshold or under withdrawal.
- Splits need recovery: the recovery window blocks an immediate second split of the same colony.
- Ids only move forward: an allocated colony id is never reused or lowered, even after a winter loss.
- Readiness is state-derived, not from a caller flag.
- No phantom value: a hive with no real colony earns no pollination fee and no honey lot.
- The refusal teaches: it names the health, the withdrawal or the recovery days, and the ledger shows the next id.
- A hive card with colony id, health percentage, withdrawal status, last split date and recovery date.
- A split dialog with the source colony, a gate result line, the health against the minimum and the id the new hive would receive.
- A colony id ledger with the high-water mark on top and every issued id below with its colony and date.
- A winter loss recap with each lost colony, its id and the surviving hives.
- A pollination card tied to colonies actually present, and a honey lot card naming its colony source.
- An empty state: "No colonies yet. Buy a colony to start the apiary."
- Warnings: health falling toward the threshold, withdrawal active, recovery open, winter approaching.
- Never hidden: a refused split, an allocated id, a colony loss, or a hive no longer backed by a colony.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Healthy source gate for a split | partial | partial | partial | `splitGate` checks queenright, population, health, withdrawal, syrup, recovery and season (`apiary-gates.ts:87-124`); the tool returns `splitBlockers` (`registry-livestock-bees-actions.ts:1032-1046`) |
| Recovery window blocks a second split | no | no | no | `splitRecoveryUntilTick` (`apiary-gates.ts:126-132`) with a 25-day default (`:22`); no UI shows the recovery date |
| Ids never reused or lowered | no | no | no | `allocateColonyId` reads the persisted high-water (`apiary-gates.ts:48-60`); the mark is a number in `extendedSystems` and appears in no record or card |
| Readiness derived from state | partial | partial | partial | `splitReady`/`splitBlockers` are published by `get_apiary_status` (`foundation.ts:808, 855-862`); the desk does not read the apiary observation |
| No phantom hive value | no | no | no | Pollination contracts show hives required (`neighbours-desk.tsx:648-676`); no card counts real colonies against a hive |
| Refusal teaches the reason | partial | partial | partial | The refusal data carries health, population, syrup and blockers; the generic receipt shows a code and bounded details (`protocol.ts:1221-1229`) |
| Hive card with health, withdrawal, recovery | partial | partial | partial | Colony records render in the Animals desk via `ANIMAL_KIND` (`animals-desk.tsx:46`), truncated to 14 fields (`records.ts:149-170`) |
| Split dialog with next id | no | no | no | `manage_bees` is one generic schema form (`apiary.ts:46-52`); no dedicated split flow |
| Colony id ledger | no | no | no | No component reads `apiaryColonyHighWater` |
| Winter loss recap | no | no | no | `springSurvivors` and the winter settlement exist (`bees.ts:291-295`); the day recap never lists notices (`feedback.ts:76-121`) |
| Pollination card tied to real colonies | partial | partial | partial | Apiary channel panel previews contracts (`neighbours-desk.tsx:630-676`); it does not count colonies present |
| Honey lot card names its colony | no | no | no | Lot views carry product and grade, not the colony source (`storage-desk.tsx:157-203`) |
| Empty state | no | no | no | No apiary screen exists to host it |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The split gate is invisible: `get_apiary_status` publishes `splitReady` and `splitBlockers` (`foundation.ts:841-842`), but no `_astro` component reads the apiary observation; the Animals desk shows colony records only.
- The recovery date is never shown: `lastSplitTick` lives on the apiary entry (`apiary-gates.ts` augmentation at `bees.ts:266-346`), and the entry itself has no id, so it produces no record for the desk to read.
- The id ledger is absent: `apiaryColonyHighWater` is a number in `extendedSystems` (`apiary-gates.ts:37-46`), so `collectEntityRecords` never turns it into an entity (`records.ts:178-232`).
- A winter loss is invisible until it is a dead-colony alert: `apiaryAlerts` reports "no live population" and low health (`bees.ts:854-960`), but there is no after-winter recap of lost ids and survivors.
- The split dialog is missing: the only path is `tool:manage_bees` in the Animals desk, with a schema form for action, colony id and inventory lot.
- Pollination value is not tied to real colonies in the UI: the contract preview lists hives required, duration and pay (`neighbours-desk.tsx:648-676`), but no card shows colonies present or the pollination factor.
- Honey lots do not name their colony: `storage-desk.tsx` shows product, quantity, moisture and grade only.
- The Animals desk's colony record is truncated at 14 fields (`records.ts:149-170`), so population, health, honey, mites and queen status compete for the visible slots.
- The glossary has no "split", "high-water mark", "colony" or "requeening" entry (`glossary.ts` ends at Digestate, `:423-433`).

## Proposed UX

- **Apiary section** (Animals desk, above the herd tabs): a hive grid of compact cards - colony id, health bar with percentage, population, queen status chip, withdrawal chip with days, feed ETA, last split day and recovery day - plus an apiary header with the next colony id and the high-water mark.
- **Hive card**: the split-ready badge ("Ready to split" or "Not yet: health 42 % of 50 %"), the blockers as a plain list, and the actions Inspect, Split, Feed, Treat, Requeen, Harvest.
- **Split dialog**: source colony, health against the minimum, withdrawal and recovery rows, the syrup reserve against 5 kg, and the id the daughter would receive; Confirm is disabled until every blocker clears, with the refusal text kept on screen.
- **Colony id ledger**: the high-water mark pinned at the top, then each issued id with its colony, issue day and status (live, lost, split from). A reused id would visibly duplicate a row.
- **Winter loss recap**: in the Day recap after spring settlement - each lost colony with its id, the survivors and the feed shortfall that caused it.
- **Pollination card**: colonies on the farm, hives requested by each contract, the shortfall and the fee that depends on real colonies.
- **Primary flow**: open the apiary -> pick a hive -> read the gate -> split or recover -> see the new colony card with its id -> read the winter recap.
- **Empty state**: "No colonies yet. Buy a colony to start the apiary."

## Data and server needs

- Add a typed `DeskViews.apiary` slice (`protocol.ts:946`) instead of the current bounded `unknown`: colonies with id, health, population, queen status, withdrawal days, syrup kg, last split day, recovery day, winter-risk band, honey grade and stored honey.
- Publish `apiaryColonyHighWater` and the issued id history (id, colony, day) from `allocateColonyId`/`withColonyHighWater` (`apiary-gates.ts:48-74`).
- Project `splitGate` results per colony into the context (`apiary-gates.ts:87-124`), including the recovery date from `splitRecoveryUntilTick`.
- Echo `splitBlockers`, `daughterId` and `highWater` in the split result data and the preview details (`protocol.ts:1240-1248`).
- Surface the winter settlement (lost ids, survivors, feed shortfall) in a `nightSummary` block or in `yesterday.notices`.
- Tie a honey lot to its colony source on the lot record so the Honey lot card can name it.
- Keep `redactSeeds` (`observation.ts:77`): colony ids and health are not RNG seeds, but the engine's random draws must stay hidden.

## Accessibility

- Keyboard path: hive grid -> split dialog -> ledger; focus returns to the hive card after a refusal.
- Health, withdrawal and recovery are icon plus text plus colour, never a red hive alone.
- Ids, percentages and day counts are written plainly; the ledger aligns id, colony and date in columns.
- Reduced motion: a new colony card simply appears; no swarm animation is required.
- Plain language: "split" is "starting a new colony from a strong one"; "high-water mark" is "the highest id ever used".

## Player mental model and learnability

- **Prerequisites:** a hive holds a colony, colonies can be split, and a weak colony cannot be multiplied.
- **Likely misconception:** that ids are labels you can choose, or that a split creates a hive for free; the gate and the ledger correct both.
- **First success:** a split refused on a weak colony, then a healthy split producing a new id.
- **Teaching order:** colony health -> split gate -> recovery window -> id allocation -> winter loss -> pollination truth.
- **Safe practice:** practice mode with one colony; a refused split costs nothing and keeps the dialog values.

## Usability risks

- **An id is reused after a loss** - prevention: the ledger shows the high-water mark and every issued id; recovery: a duplicate is rejected by the invariants and flagged on the ledger row.
- **A weak colony is split** - prevention: the gate shows health against the threshold before confirm; recovery: the refusal names the recovery actions.
- **A phantom hive earns a fee** - prevention: the pollination card counts only colonies present; recovery: the honey lot names its colony.
- **Trust risk: two hives share one id** - prevention: the ledger is read-only and unique; recovery: the apiary integrity card flags the duplicate.

## Emotional experience and pacing

- **Before:** expansion greed - more hives must mean more honey.
- **During:** friction as the gate and the ledger refuse the shortcut.
- **After:** respect for the biology, then satisfaction when a real colony grows.
- **Peak and ending:** the peak is the high-water id revealed after a loss; the ending is a healthy apiary where every hive is a colony. Remove the feeling that ids are arbitrary.

## Juice and feedback moments

- **Split succeeds** (level 3): a new colony card appears with its fresh id and health; reduced motion: a static card; sound: a soft buzz, opt-in.
- **Split refused** (level 2): the gate chip settles with the reason - health, withdrawal or recovery; reduced motion: a static chip; sound: one low note, opt-in.
- **Held exploit: an id is reused** (level 3): a static "Finding: a colony id was issued twice" banner holds the ledger row until acknowledged; reduced motion: the same banner; sound: none - this must not feel like a reward.

## Open questions

- Should colony ids be visible to players at all, or only the high-water mark?
- Is the high-water mark per apiary or per farm?
- Do we teach the id system as a mechanic, or keep it as background integrity?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The split gate refuses an unhealthy or withdrawn source.
- [ ] The recovery window prevents an immediate second split.
- [ ] Colony ids are never reused or lowered below the persisted high-water mark.
- [ ] Split readiness is derived from persisted colony state, not caller flags.
- [ ] A phantom hive earns no pollination fee and no honey lot.

## Core dependencies (out of scope)

- The split gate, its health threshold and the recovery window are engine authority.
- Colony id allocation and the persisted high-water mark are engine state.
- Split readiness derived from colony state is engine behavior.
- State invariants that reject duplicate colony ids are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The split gate is invisible: `get_apiary_status` publishes `splitReady` and `splitBlockers` (`foundation.ts:841-842`), but no `_astro` component reads the apiary observation; the Animals desk shows colony records only.
  - The recovery date is never shown: `lastSplitTick` lives on the apiary entry (`apiary-gates.ts` augmentation at `bees.ts:266-346`), and the entry itself has no id, so it produces no record for the desk to read.
  - The id ledger is absent: `apiaryColonyHighWater` is a number in `extendedSystems` (`apiary-gates.ts:37-46`), so `collectEntityRecords` never turns it into an entity (`records.ts:178-232`).
  - A winter loss is invisible until it is a dead-colony alert: `apiaryAlerts` reports "no live population" and low health (`bees.ts:854-960`), but there is no after-winter recap of lost ids and survivors.
  - The split dialog is missing: the only path is `tool:manage_bees` in the Animals desk, with a schema form for action, colony id and inventory lot.
  - Pollination value is not tied to real colonies in the UI: the contract preview lists hives required, duration and pay (`neighbours-desk.tsx:648-676`), but no card shows colonies present or the pollination factor.
  - Honey lots do not name their colony: `storage-desk.tsx` shows product, quantity, moisture and grade only.
  - The Animals desk's colony record is truncated at 14 fields (`records.ts:149-170`), so population, health, honey, mites and queen status compete for the visible slots.
  - The glossary has no "split", "high-water mark", "colony" or "requeening" entry (`glossary.ts` ends at Digestate, `:423-433`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
