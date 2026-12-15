# Hive multiplier and colony ids - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/28-hive-multiplier-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk already shows each hive's health, a state-derived split-ready chip and the engine's split blockers verbatim, and the high-water id allocation is a real persisted engine rule; but the colony id is the primary card label, there is no split dialog with a gate line and next id, no id ledger, no winter loss recap, and the split itself is one option in a generic `manage_bees` form.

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
- No colony id is an input or a primary card label; hives are chosen by name and health.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Split gate refuses unhealthy or withdrawn source | partial | partial | partial | Blockers are built in `splitGate` (`apiary-gates.ts:87-124`) and listed in the hive detail (`apiary-desk.tsx:348-357`); the split verb is a select option in a generic form (`action-fields.ts:247-259`, `840-847`) |
| Recovery window prevents a second split | partial | partial | partial | Blocker text "colony is inside split recovery" (`apiary-gates.ts:113-115`); the recovery date (`126-131`) is never shown |
| Ids only move forward | no | no | no | High-water is persisted engine state (`apiary-gates.ts:39-70`, `bees.ts:2034`); no component displays it |
| Readiness is state-derived | yes | partial | partial | `splitReady` comes from `splitGate` in the observation (`observe-views.ts:4452-4453`) and is parsed (`apiary-plan.ts:304-309`), chipped at `apiary-desk.tsx:225` and listed as a need at `406` |
| No phantom hive value | partial | no | no | Pollination rows exist only for real hives (`apiary-plan.ts:527-553`, `apiary-desk.tsx:659-732`); no "empty hives do not count" note, and no honey lot card names its colony source |
| Refusal teaches with numbers and next id | partial | partial | partial | Blockers carry numbers ("health is below 50%", `apiary-gates.ts:101-103`); the next id is not shown anywhere |
| Split deal block before Confirm | no | partial | no | The generic action dialog summarises whatever the tool returns (`action-dialog.tsx:694-730`); no colony deal block |
| Receipt with new id and recovery date | partial | partial | partial | The generic receipt prints the outcome and money lines (`action-dialog.tsx:883-981`); no apiary-specific receipt |
| Colony id ledger | no | no | no | Nothing renders the issued ids beside the high-water mark |
| Winter loss recap | partial | no | no | `winterRisk` chip (`apiary-desk.tsx:220-224`) and `springSurvivors` field (`apiary-plan.ts:68`, `319-321`); no loss recap |
| Empty state | partial | partial | partial | "No hives yet. Place a hive near bloom..." (`apiary-desk.tsx:384-394`); not the prompt's "buy a colony" state |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The colony id is the primary label on the hive card, the siting card, the bloom placement list, the forage gauge and the pollination rows (`apiary-desk.tsx:218`, `526`, `553`, `638`, `688`, `720`) - exactly what the acceptance criteria forbid.
- No split dialog: splitting is `action: 'split'` in a `manage_bees` select whose only other field is an optional `colonyId` with the hint "blank uses the first colony" (`action-fields.ts:840-847`). A player can split the wrong colony by leaving it blank.
- The gate is shown after selection in the detail panel (`apiary-desk.tsx:348-357`), not before the split is confirmed; the health threshold itself is not presented as "68% / 50% minimum".
- The recovery window has a string but no date; `splitRecoveryUntilTick` (`apiary-gates.ts:126-131`) is never projected.
- The high-water mark and the id ledger are absent: allocation is `apiary-gates.ts:39-70` and the state field is `apiaryColonyHighWater` (`apiary-gates.ts:11`), with no view.
- No winter loss recap; `springSurvivors` is parsed but never rendered (`apiary-plan.ts:319-321`).
- No honey lot card ties a lot to its colony; the pollination card is the only colony-linked value, and it lacks the "empty hives do not count" sentence.
- The split has no receipt with the new id, carried health and recovery date; the generic receipt prints cents fields only (`action-dialog.tsx:905-934`).
- `glossary.ts` has no "split", "high-water mark" or "recovery window" entry, so the plain-language promise is unmet.

## Proposed UX

- **Hive card:** lead with a human hive name and a health band ("Willow hive - Good 68%"), demote the colony id to a small read-only tag, and keep the split-ready chip (`apiary-desk.tsx:225`).
- **Split dialog (new):** source picker by hive name, health row "68% - above the 50% minimum", withdrawal row with days left, recovery row "next split allowed day 214", and a deal block "Colonies 4 -> 5 · new id B-007 · high-water 6 -> 7". Confirm stays disabled with the gate reason while a blocker stands.
- **Refusal card:** names the failed gate in words and numbers, keeps the source colony chosen, and offers the recovery action (feed, treat, wait).
- **Receipt:** new colony tag with its id, health carried, recovery date, and a "view in ledger" link.
- **Colony id ledger (Apiary card):** the high-water mark at the top, then every issued id with its hive name, status and date - so a reuse would be obvious. Read-only, filterable by hive name, never an id text box.
- **Winter loss recap:** each lost colony with its id and the surviving hives, shown after winter close, with a note that ids are not recycled.
- **Pollination card:** fee rows tied to colonies present, with one line "A hive with no colony earns nothing."
- **Honey lot card:** the lot's colony source beside grade and quantity.
- **Primary flow:** open Apiary -> read hive health and split chip -> Split -> gate lines -> deal block -> Confirm -> receipt with the new id -> ledger shows it above the old mark.
- **Empty state:** "No colonies yet. Buy a colony to start the apiary."

## Data and server needs

- Project `apiaryColonyHighWater` and the issued id list into the apiary desk slice (`protocol.ts:2359` is `unknown` today).
- Publish the split recovery date (from `splitRecoveryUntilTick`, `apiary-gates.ts:126-131`) and the health threshold beside the current health.
- Return the allocated id and carried health in the split result details so the receipt is engine-true.
- Publish winter losses and survivors per colony (`springSurvivors` exists on the hive row, `apiary-plan.ts:320`).
- Publish the pollination fee per colony and the honey lot's colony source.
- Keep the gate result and blockers server-side (`apiary-gates.ts:87-124`); the UI must never recompute readiness.

## Accessibility

- Keyboard path: hive grid -> split dialog -> source picker -> Confirm/Cancel; focus returns to the hive card after a refusal.
- Health, withdrawal and recovery are icon plus text plus colour - "Withdrawal - 6 days" - never a red hive alone.
- Ids, percentages and day counts are written plainly, and the ledger aligns id, name and date in tabular figures.
- Reduced motion: the new colony card simply appears; no swarm animation is required.
- Plain language: "split" as "starting a new colony from a strong one", "high-water mark" as "the highest id ever used" - both need glossary entries.
- At 360 px the hive grid, split dialog and ledger reflow to one column with no horizontal scroll; the ledger's id column never pushes the date off screen.
- The split dialog is keyboard-complete, targets are 44 px, and the refusal card is a live region so a screen reader hears the gate reason without hunting.

## Player mental model and learnability

- **Prerequisites:** a hive holds a colony, colonies can be split, and a weak colony cannot be multiplied.
- **Likely misconception:** that ids are labels you can choose, or that a split creates a hive for free; the gate and the ledger correct both.
- **First success:** a split refused on a weak colony, then a healthy split that produces a new id above the mark.
- **Teaching order:** colony health -> split gate -> recovery window -> id allocation -> winter loss -> pollination truth.
- **Safe practice:** practice mode with one colony; a refused split costs nothing and leaves the apiary unchanged.

## Usability risks

- **An id is reused after a loss** - prevention: the ledger shows the high-water mark and every issued id; recovery: a duplicate is rejected by the engine invariant (`apiary-gates.ts:39-70`).
- **A weak colony is split** - prevention: the gate line shows health against the threshold before Confirm; recovery: the refusal names feed, treat or wait.
- **A phantom hive earns a fee** - prevention: the pollination card counts only colonies present; recovery: the honey lot names its colony.
- **Trust risk: two hives share one id** - prevention: the ledger is read-only and unique; recovery: the apiary invariant card flags it.
- **The split verb acts on the wrong colony** - prevention: a required source picker, never "blank uses the first colony"; recovery: the refusal keeps the chosen hive.
- **A skipped inspection reads as healthy** - prevention: "health unknown" instead of a percentage or zero; recovery: schedule an inspection from the hive card.

## Emotional experience and pacing

- **Before:** expansion greed - more hives must mean more honey.
- **During:** friction as the gate and the ledger refuse the shortcut.
- **After:** respect for the biology, then satisfaction when a real colony grows.
- **Peak and ending:** the peak is the high-water id revealed after a loss; the ending is a healthy apiary where every hive is a colony. Remove the feeling that ids are arbitrary.

## Juice and feedback moments

- **Split succeeds** (level 3): a new colony card appears with its fresh id and health; reduced motion: static card; sound: a soft buzz, opt-in.
- **Split refused** (level 2): the gate chip settles with the reason - health, withdrawal or recovery; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: an id is reused** (level 3): a static "Finding: a colony id was issued twice" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should colony ids be visible to players at all, or only the high-water mark?
- Is the high-water mark per apiary or per farm?
- Do we teach the id system as a mechanic, or keep it as background integrity?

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

- The split gate, its health threshold and the recovery window are engine authority (`apiary-gates.ts:87-131`).
- Colony id allocation and the persisted high-water mark are engine state (`apiary-gates.ts:39-70`).
- Split readiness derived from colony state is engine behaviour (`observe-views.ts:4452-4453`).
- State invariants that reject duplicate colony ids are engine checks.
- Winter loss and pollination fee calculations are engine behaviour (`bees.ts`); the UI only displays them.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
