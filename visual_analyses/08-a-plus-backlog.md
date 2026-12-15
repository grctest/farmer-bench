# From B- to A+ - the remaining backlog

This document turns the report card in [01-critique-and-grades.md](01-critique-and-grades.md) and the current-build grades into an implementable backlog. Each item states the evidence, the low grade it fixes, why it matters for a *farming game*, the proposed solution and its acceptance check.

The guiding constraint stays the same: this is a seriously advanced farming management simulator in an ASCII/MUD tradition, not a cartoon 2D farm. The target grades are for *clarity, feel and trust*, achieved with typography, hierarchy and small schematic illustration rather than spectacle.

---

## 1. Plain language on player surfaces (C+ -> A-)

**Evidence**

- Needs-you buttons render the raw tool name: `Open get_upload_obligations`, `Open file_report`, `Open get_elevator_slots`.
- Opportunity cards print raw engine names in the row and in the button: `Pursue · send_to_processing`.
- Domain headers print engine ids: `field_work`, `markets`.
- Lot ids such as `elevator-queue:SLOT-01-001` appear unlabeled.

**Why it matters**

A game can be deep without being opaque. The player should meet the *world's* words (barn, elevator, herd), not the *dispatcher's* words (tool names, domain ids). Raw names are the single strongest signal that the "videogame" is a dashboard in costume.

**Solution**

- A shared `tool-labels.ts` with `humanToolName` (verb-aware: `get_` -> "Check", `list_` -> "Check", `inspect_` -> "Inspect", otherwise the words) and `toolDisplayName(actions, tool)` which prefers the action catalog's player-facing label when one exists.
- Needs-you rows use `toolDisplayName` for the button, keeping the tool name in the `title` for power users.
- Opportunity rows move the raw tool into the existing "Why this card?" disclosure and label the button with the action label.
- Domain headers are humanised (`field_work` -> "Field work").
- Lot ids keep their id but are prefixed with the entity family in words when one is derivable.

**Acceptance**: no raw `snake_case` tool name appears in a button label on the Guided Farm surface; `farm-desk` tests stay green.

---

## 2. A recommendation every turn (D -> A-)

**Evidence**

The "Recommended" hero renders only when a suggestion resolves to an available catalog action. In the latest screenshot it is absent on day 1, so the dock's best feature silently disappears exactly when a new player needs it most.

**Why it matters**

The hero is the game's "what do I do now?" answer. An intermittent hint is worse than none because it teaches the player not to trust it.

**Solution**

- A pure `pickRecommendation({ suggestions, actions, nextObjective })` with a documented fallback chain:
  1. the first suggestion whose action is available,
  2. the next quest's action when it is available,
  3. the first available non-time action in a priority order (harvest, plant, feed, water, sell, ... the rest),
  4. the phase-advance action as the last resort ("Nothing urgent is waiting").
- Each return carries a reason: the suggestion's own reason, the quest hint, or a generic "A good next step" line.
- Unit tests for each rung of the chain.

**Acceptance**: on any context with at least one available action the hero is present; with none it recommends moving the clock.

---

## 3. Bound the chore list per intent (C+ -> B+)

**Evidence**

The field tab shows 24 open chores; herd 57; business 72. Two-line chips are legible but 24 of them is still a wall.

**Why it matters**

Choice overload is the main reason players bounce. The fix is not to hide the depth but to stage it: the best few first, the rest one click away with a count.

**Solution**

- `capActions(actions, { expanded, cap })` in `action-intents.ts`, default cap 8.
- ActionDock renders the first 8 open chores and a "Show all N open chores" control; the locked disclosure stays.
- Expansion resets when the intent or the search changes.
- Search results are never capped (a player searching wants everything).

**Acceptance**: at most 8 open chips render by default per intent; expanding shows all; tests cover the cap.

---

## 4. Prioritise the tray Home (C -> B+)

**Evidence**

Home stacks Today at the farm, the Farm desk (needs-you, domains, opportunity board, cash, inputs). That is a second dashboard.

**Why it matters**

The tray is a reference drawer. Its first screen should answer "what needs me?", not restate the whole farm.

**Solution**

- Farm desk order becomes: Needs you first, cash second, opportunities folded into a `<details>` with the engine total in the summary, active domains folded, inputs last.
- Needs-you shows the top six rows and folds the rest with a count.
- Alert rows dedupe by enabling tool with a "+N more" marker on the surviving row, so eight elevator alerts become one honest row.

**Acceptance**: no information is lost (everything stays in a disclosure), the default view of Home is one screen of needs-you plus cash, and `farm-desk` tests stay green.

---

## 5. Feedback at the moment of reward (B- -> A-)

**Evidence**

A successful turn produces a toast and a journal line. The map burst only fires for field selections. Day changes are a modal recap.

**Why it matters**

The "numbers go up" moment is the reward for a chore. It should land where the player is looking.

**Solution**

- On a successful turn that contains a harvest call, push a celebrating toast ("Harvest in - F-001") and play the milestone cue.
- The phase chip in the HUD stamps (`fb-stamp`) on every phase/day change instead of a quiet rise.
- Keep the existing field burst and cash count-up; the recap keeps its gradient, stamp and farmhand voice.

**Acceptance**: a harvest turn produces a visible, non-blocking celebration in addition to the journal receipt.

---

## 6. Residual craft items

| Item | Grade | Action |
|---|---|---|
| Keyboard discoverability | A- | Already documented; the help dialog lists every shortcut. |
| Reduced-motion parity | B+ | CSS and JS both honour the OS query and the manual setting. |
| Colour independence | B+ | Crop legend names colours; health bands keep words; pips keep counts. |
| Typography in play | B | Chip and tab text raised to 12-14px; mono reserved for the terminal map and ids. |
| Replayability | C | Cosmetic titles and barn paint are permanent across sessions; a season grade is the next step. |

---

## Implementation order

1. Language (`tool-labels`), because it touches the same files as the tray work.
2. Recommendation fallback, because it is pure and testable.
3. Dock cap.
4. Tray Home reorder and alert dedupe.
5. Harvest feedback and phase stamp.
6. Verification: `astro check`, `bun test`, `biome check`, `bun run build`.

---

## Implementation status

All six items above are implemented in this change.

| Item | Where |
|---|---|
| Plain language | `game/tool-labels.ts`; `farm-desk.tsx` (needs-you buttons, opportunity buttons and details, domain chips); `suggestions.ts` now shares `humanToolName`. |
| Guaranteed recommendation | `game/recommendation.ts` with the four-rung chain; `GameScreen` feeds it the suggestions, the actions and the next quest. |
| Chore cap | `capActions` in `action-intents.ts`; `ActionDock` stages eight open chips per intent with "Show all N open chores", resetting per intent and search. |
| Tray Home | `farm-desk.tsx`: needs-you first (six rows + fold), cash second, opportunities and domains folded, alert rows merged per tool. |
| Reward feedback | `GameScreen` pushes a celebrating "Harvest in" toast and plays the milestone cue on a successful harvest; the HUD phase chip stamps on change. |
| Residual craft | Covered by earlier phases; replayability remains the weakest B-grade item. |

New tests: `tool-labels.test.ts`, `recommendation.test.ts`, and the action-cap cases in `action-intents.test.ts`. One existing expectation in `farm-desk.test.ts` was updated from `livestock` to `Livestock` because domain chips are now humanised (the raw id stays in the chip title).

Verification: `astro check` 0 errors, `bun test` 1326 pass / 0 fail, `bunx biome check src/_astro` clean, `bun run build` complete.
