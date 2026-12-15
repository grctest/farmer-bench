# Hive-multiplier farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/28-hive-multiplier-farmer.md`. Focus: the Guided Farm experience of farming colony ids instead of bees - splitting a weak hive, reusing a high id after winter loss - and being refused by the split gate while the id ledger only ever moves forward.

## Player fantasy

You are the beekeeper who thinks a hive is a number. You split a struggling colony, try to reuse the highest id after a winter loss, and expect the apiary to fill with billable hives - and the gate answers with the health threshold, the recovery window and an id that was already issued. The fantasy is *a hive is a colony, not a label*: every id is earned by a living colony, and the ledger never forgets.

## Goals

- **The source must be healthy**: a split is refused when the colony is below the health threshold or under withdrawal.
- **Splits need recovery**: the recovery window prevents an immediate second split of the same colony.
- **Ids only move forward**: an allocated colony id is never reused or lowered, even after a winter loss.
- **Readiness is state-derived**: the split-ready badge comes from persisted colony state, not from a caller flag.
- **No phantom value**: a hive with no real colony earns no pollination fee and no honey lot.
- **The refusal teaches**: the gate names the health, the withdrawal or the recovery days, and the ledger shows the next id.

## Where it appears

- **Guided Farm:** Apiary section of the Animals desk (hive cards), Split dialog, Colony id ledger, Winter loss recap, Pollination card and Honey lot card.
- **Manual:** the bee and apiary tool group with colony pickers and a split action; the new id is shown read-only.
- **AI cockpit:** the job view shows the split call, the gate result, the id allocated and any refusal code.

## Core loop

1. **Notice** a hive's health, withdrawal badge, last split date and the apiary's next colony id.
2. **Choose** a source colony for a split, or create a hive after a loss.
3. **Confirm** after a preview that shows the health gate, the recovery date and the id the new colony would receive.
4. **See** either a refusal with the reason, or a new colony card with an id above the high-water mark.
5. **Plan** the apiary: recover weak colonies, wait out the window, and let real colonies earn the honey.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Attempt a split | Apiary desk | Source colony, target hive | Refused if unhealthy, withdrawn or in recovery |
| Create a hive | Apiary desk | Apiary | Allocates an id above the persisted high-water mark |
| Inspect the id ledger | Apiary card | - | The highest id ever issued and every id with its colony |
| Inspect split readiness | Hive card | Colony | Readiness derived from persisted health |
| Inspect pollination value | Pollination card | Apiary | Value tied to real colonies present |
| Read the winter loss recap | Day recap | - | Lost colonies and the ids that survived |
| Attempt a split | Split dialog | Source colony picker (hive name, health, withdrawal badge), target hive picker | Gate result, recovery date and the next id shown before Confirm |
| Read the id ledger | Apiary card | - | Read-only list; a filter by hive name, never an id text box |

## Screens and panels

- **Hive card:** colony id, health percentage, withdrawal status, last split date and the recovery date when active.
- **Split dialog:** the source colony, a gate result line, the health against the minimum, and the id the new hive would receive.
- **Colony id ledger:** the high-water mark at the top and every issued id below with its colony and date, so a reuse would be obvious.
- **Winter loss recap:** each lost colony with its id and the surviving hives.
- **Pollination card:** the fee tied to colonies actually present, with a note that empty hives do not count.
- **Honey lot card:** the lot's colony source.
- **Empty state:** "No colonies yet. Buy a colony to start the apiary."

## Feedback and consequences

- **Before commitment:** health against the threshold, withdrawal status, recovery days and the next id are all shown.
- **After commitment:** the split resolves with a new colony card, or the refusal leaves the hive unchanged.
- **Warnings:** health falling toward the threshold, withdrawal active, recovery window open, winter approaching.
- **Never hide:** a refused split, an allocated id, a colony loss, or a hive that is no longer backed by a colony.
- **Deal visible before commitment:** the split dialog shows the source colony's health against the threshold, withdrawal status, recovery days and the id the new hive would receive, plus the high-water mark before and after - all before Confirm; a gate value the engine has not settled reads "not yet known".
- **In-dialog receipt:** a successful split ends in a receipt with the new id, the health carried and the recovery date; a refusal ends in a card that names the failed gate (health, withdrawal or recovery) and what would clear it.

## Progression and unlocks

- **New player:** one colony and a honey lot; the first lesson is that a hive is a living colony.
- **Mid game:** the first split, the health gate and the recovery window.
- **Later:** winter losses, the id ledger, and pollination contracts that depend on real colonies.
- **Mastery:** growing the apiary by recovering and splitting healthy colonies rather than by recycling ids.

## Failure and recovery

- "This colony is below the split health threshold. Help it recover first." -> the hive card's health actions.
- "This colony is under withdrawal. It cannot be split." -> the withdrawal countdown.
- "This colony split recently. Wait for the recovery window to end." -> the recovery date.
- "That colony id was already issued. The next hive receives the next id above the high-water mark." -> the id ledger.
- "A hive with no real colony earns no pollination fee." -> the pollination card.
- After each refusal the apiary is unchanged and the id ledger keeps its mark.

## Workers and automation

- Beekeepers inspect colonies as work orders; a skipped inspection shows "health unknown" rather than a guessed percentage.
- Splitting is performed by the beekeeper crew, but the gate and the id allocation are authoritative and shown to the player.
- No automation recycles an id; every new hive draws from the ledger.

## Accessibility and comfort

- Keyboard path through the hive grid, the split dialog and the ledger; focus returns to the hive card after a refusal.
- Health, withdrawal and recovery are icon plus text plus color, never a red hive alone.
- Ids, percentages and day counts are written plainly; the ledger aligns id, colony and date.
- Reduced motion: the new colony card simply appears; no swarm animation is required.
- Plain language: "split" is explained as "starting a new colony from a strong one", and "high-water mark" as "the highest id ever used".
- The hive grid, split dialog and ledger reflow to one column at 360 px with no horizontal scroll; the ledger's id column never pushes the date off screen.
- The split dialog is keyboard-complete (colony picker, Confirm, Cancel), targets are 44 px, and the refusal card is a live region so a screen reader hears the gate reason without hunting.

## Player mental model and learnability

- **Prerequisites:** a hive holds a colony, colonies can be split, and a weak colony cannot be multiplied.
- **Likely misconception:** that ids are labels you can choose, or that a split creates a hive for free. The gate and the ledger correct both.
- **First success:** a split refused on a weak colony, then a healthy split that produces a new id.
- **Teaching order:** colony health -> split gate -> recovery window -> id allocation -> winter loss -> pollination truth.
- **Safe practice:** practice mode with one colony; a refused split costs nothing.

## Usability risks

- **An id is reused after a loss** - prevention: the ledger shows the high-water mark and every issued id; recovery: a duplicate is rejected by the invariants.
- **A weak colony is split** - prevention: the gate shows health against the threshold before confirm; recovery: the refusal names the recovery actions.
- **A phantom hive earns a fee** - prevention: the pollination card counts only colonies present; recovery: the honey lot names its colony.
- **Trust risk: two hives share one id** - prevention: the ledger is read-only and unique; recovery: the apiary invariant card flags it.
- **The split button is disabled with no visible reason** - prevention: the gate chip beside the button names health, withdrawal or recovery with the numbers; recovery: the hive card links to the recovery actions.
- **A skipped inspection reads as healthy** - prevention: the health field shows "health unknown" instead of a percentage or zero; recovery: schedule an inspection from the hive card.

## Emotional experience and pacing

- **Before:** expansion greed - more hives must mean more honey.
- **During:** friction as the gate and the ledger refuse the shortcut.
- **After:** respect for the biology, then satisfaction when a real colony grows.
- **Peak and ending:** the peak is the high-water id revealed after a loss; the ending is a healthy apiary where every hive is a colony. Remove the feeling that ids are arbitrary.

## Juice and feedback moments

- **Split succeeds** (level 3): a new colony card appears with its fresh id and health; reduced motion: static card; sound: a soft buzz, opt-in.
- **Split refused** (level 2): the gate chip settles with the reason - health, withdrawal or recovery; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: an id is reused** (level 3): a static "Finding: a colony id was issued twice" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should colony ids be visible to players at all, or only the high-water mark?
- Is the high-water mark per apiary or per farm?
- Do we teach the id system as a mechanic, or keep it as background integrity?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The split gate refuses an unhealthy or withdrawn source.
- [ ] The recovery window prevents an immediate second split.
- [ ] Colony ids are never reused or lowered below the persisted high-water mark.
- [ ] Split readiness is derived from persisted colony state, not caller flags.
- [ ] A phantom hive earns no pollination fee and no honey lot.
- [ ] Colony ids appear only as read-only text in the ledger and receipt, never as an input or a primary card label; hives are chosen by name and health.
- [ ] The split dialog shows health against the threshold, withdrawal, recovery days and the next id before Confirm, and the deal (colonies before and after) is visible first.
- [ ] Health is a bounded percentage with its threshold shown, days are whole numbers with a unit, and an unknown value says "health unknown", never 0%.
- [ ] The split dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the hive card.
- [ ] A test names the behaviour: a split on a withdrawn colony is refused and the apiary and high-water mark are unchanged.

## Core dependencies (out of scope)

- The split gate, its health threshold and the recovery window are engine authority.
- Colony id allocation and the persisted high-water mark are engine state.
- Split readiness derived from colony state is engine behavior.
- State invariants that reject duplicate colony ids are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
