# Phase 8 - validation without playtesters

A solo developer cannot run playtests, so validation is done by process: a heuristic pass, a cognitive walkthrough, a cold-start self-test, error injection and instrumentation. This document records each pass against the current Guided Farm build. It is honest about what these methods cannot prove.

## 1. Heuristic pass (the ten lens questions)

| # | Question | Finding | Verdict |
|---|---|---|---|
| 1 | **Mental model** - who is the player mentally? | The start screen says "Pick chores from a menu, confirm the cost, and the farm work is handled for you". A player with no farming background meets a real farm; a player expecting a benchmark cockpit finds one under Run details. | Good. The welcome card names the role ("You run the farm"). |
| 2 | **First success** - the one satisfying thing first? | The recommendation hero plus the first quest ("Plant a crop") point at the same action. The hero now always resolves to something available. | Good, with one caveat: planting needs a field and seed, so the first success can still be a few steps away. Open question below. |
| 3 | **Learnability** - what is taught, in what order, by doing or reading? | One welcome card, then learning by doing through the quest ladder. Systems stage in: locked chores collapse, Plan opens on day 3. | Good. The specialist tasks (bees, pond, beneficials) sit in the folded part of the ladder. |
| 4 | **Hierarchy** - always visible / one layer down / withheld? | Always: HUD, farm, dock, tray tabs. One layer down: run details, locked chores, opportunities, domains, journal. Withheld: none - every record the observation publishes is reachable. | Good. |
| 5 | **Usability risks** - three likely mistakes, prevented/recovered? | (a) Spending a round on a read-only check - the action dialog says "This is a read-only check. It will not change the farm." (b) Confirming the wrong field - the target is preselected from the map selection and shown in the dialog summary. (c) Losing the plan - a plan is blocked from ending the phase except as its last call. | Good. |
| 6 | **Emotion** - before / during / after? | Before: a big farm and a clear next action. During: a form with a preview. After: a journal receipt, a toast, a cash delta, a burst on the field. | Fair. The reward is real but small; a harvest is the only celebrated moment. |
| 7 | **Trust** - settled vs estimated? | Estimates carry "(estimate)" on cash rows, the HUD labels fidelity, and the recap separates settled from estimated. | Strong. |
| 8 | **Juice** - moments, levels, reduced motion? | Phase stamp, field burst, cash count-up, milestone fanfare and opt-in cues; CSS and the count-up both honour reduced motion. | Good for level 2-3. |
| 9 | **Mode** - does Guided Farm meet its standard? | Usable -> convenient -> pleasurable is met; *meaningful* is only partly met (no narrative, cosmetic progression only). | Fair. |
| 10 | **Unknowns** | Whether a real player finds the first harvest in five minutes, whether the dock cap is the right number, whether the sound cues are pleasant. | See section 6. |

## 2. Cognitive walkthrough - the first five minutes

1. **Open `/game`.** The page shows "Start a farm" with a name, farmer, horizon, seed and blind-seed fields, a primary "Start farming" button and a "Next up" card. *Question a player asks:* "What do I type here?" *Answer:* the defaults are filled in; the primary button is obvious.
2. **Start.** The HUD appears with the farm name, phase chip, cash, weather, ten round pips and a primary "Next phase". The map shows fields, the dock shows intent tabs.
3. **Welcome card.** One card, four bullets, "Start farming". It names the recommended chore and the round pips.
4. **Coach mark.** "New here? Start with the recommended chore." The hero below names the chore and its reason with a "Do it" button.
5. **Pick the chore.** The action dialog opens with the target preselected from the map, the inputs prefilled from suggestions, a hint line and a preview button.
6. **Preview, then confirm.** The preview lists the projected effects; confirm submits.
7. **After.** A toast, a journal line, the field burst, the cash count-up, the quest ladder advances, the pips drain.

**Friction found:** step 5 can ask for values the player does not understand (seed variety, population factor). The dialog shows units and suggestions, and optional fields stay blank, so a player can always accept the defaults. **Friction by design:** the real farm's depth. It is disclosed, not removed.

## 3. Cold-start self-test

A new farm with no documentation and no prior session:

- Every tab is reachable, the default Home tab leads with needs-you.
- The Plan tab is visibly locked with the reason, so its absence is explained.
- Every button that is disabled says why on its face or in its title.
- The Handbook button is on the utility row with 57 glossary terms.
- Nothing requires the player to know a tool name: the raw names are confined to titles and disclosures.

Pass with one note: the Journal and Home panels are long on a busy day; the tray always offers a way out (tab switch), and the HUD stays visible.

## 4. Error injection

| Injected fault | Expected behaviour | Observed design |
|---|---|---|
| Action blocked by phase | The chip is muted with "Not available in this phase" on its face; clicking is disabled. | Covered by `farm-summary`/dock rendering; the night banner also lists locked chores. |
| Zero cash | Actions that cost money are refused by the engine; the journal explains the code in plain words and the toast says it failed. | `explainCode` covers `INSUFFICIENT_FUNDS`/`INSUFFICIENT_CASH`; a failed turn is counted as `action_blocked`. |
| Full elevator | The alert names the elevator and the enabling tool; needs-you merges the repeats. | `needsYouRows` dedupes per tool with "+N more". |
| Unknown id / machine | `UNKNOWN_ID`, `UNKNOWN_MACHINE`, `UNKNOWN_SPECIES` are explained in the journal. | Covered in `language.ts`. |
| Stale context | The farm desk stamps "the farm has moved since" when the build time is behind the session. | `freshnessState`. |
| Malformed stored journal/telemetry | Readers degrade to empty state instead of throwing. | `readJournal`/`parseTelemetrySnapshot` parse defensively and are unit-tested. |

## 5. Instrumentation

Local, per-session counters in localStorage (`game/telemetry.ts`), shown in the Developer card when dev mode is on. Nothing leaves the machine.

| Event | Question it answers |
|---|---|
| `session_started` | How often a farm is opened versus continued. |
| `action_chosen` / `action_blocked` | Whether chores land or are refused, and the first day a chore happened. |
| `suggestion_clicked` | Whether the recommendation hero is actually used. |
| `panel_opened` | Which tray panels players open - where attention goes. |
| `harvest` | The first harvest day, the core "am I getting it" signal. |

## 6. What these passes cannot prove

- **Fun and flow** need real players. Heuristics only rule out known failure modes.
- **Visual quality** was checked by structure and rasterized composition, never by a human eye in this environment.
- **Sound** is synthesized and opt-in; nobody has listened to it here.
- **Mobile** layout stacks correctly by class structure but was not touched on a device.

Open questions for the first real players: does the field chore list (capped at eight) still feel too long on day 1; is the first harvest reachable inside five minutes; are the cues pleasant or annoying; do players understand "round" from the pips alone.
