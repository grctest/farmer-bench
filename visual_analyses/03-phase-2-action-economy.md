# Phase 2 - legible action economy

> Status: implemented. See [05-implementation-log.md](05-implementation-log.md).

## Goal

Turn the flat wall of ~100 buttons into a small set of intent groups where every chip says what it does and what it costs before you press it, and exactly one action is recommended with a reason.

Target grades moved: action economy legibility D -> A-, meaningful choice C- -> B+, action discoverability C- -> B+, suggestion quality D- -> B+.

## Problems addressed

1. `partitionActionGroups` only hides groups with zero available actions; every other group renders flat (`action-catalog.ts`).
2. Chips show only the label; cost, consequence and blocked reason are in a `title` tooltip at best.
3. Market, animals and crops are interleaved by verb with no sense of what the player is trying to accomplish.
4. The suggestions panel repeats "Handle get_elevator_slots" five times because alerts are deduped only for pest/weather in `suggestions.ts`.
5. No action is ever recommended with a reason.

## Design

### Intent grouping (`game/action-intents.ts`)

Map action verbs to player intents:

| Intent | Verbs | Meaning |
|---|---|---|
| `Care for this field` | crops, forage | Field work: plant, till, spray, harvest... |
| `Care for the herd` | animals | Feed, water, treat, breed... |
| `Run the business` | market | Sell, buy, contract, store... |
| `People and machines` | people | Hire, train, assign, repair... |

- **Why intents not verbs:** the player thinks "my field needs work", not "I am doing a crops verb". Intents are the mental model; verbs are the engine's.
- **Why keep the verb as a sub-label:** power users and the benchmark audience still need the exact taxonomy, and hiding it entirely would make the screen lie about what the engine did.

### Chip anatomy (`ActionChip`)

```
[ label                 ]   <- one line, plain language
[ consequence . cost    ]   <- second line, or the blocked reason
```

- **Consequence line:** derived from the action's own description (first sentence), and from the target selection when one exists ("F-001 - 40 ac").
- **Cost line:** shows what the catalog can honestly show today: the round cost (`1 round`) and, when an input is a number/money field, the unit it is priced in. The engine does not publish a flat cash price per action, so the chip must **not** invent one. Where a price is known only after inputs are chosen, the chip says `priced in preview`.
- **Blocked chips:** render the reason on the face (`Not available in this phase - unlocks after Night`), not only in a tooltip, and keep them visible-but-muted inside their group so the player learns what exists.
- **Why not put every blocked action in a collapsed `<details>`:** discovery of future verbs is what teaches the player the farm's depth; hiding them entirely made the earlier "More chores" disclosure the place where learning went to die.

### One recommendation

- Pick the first suggestion from `buildSuggestions` that resolves to an available action, render it as a hero card above the groups with its reason and a single primary button.
- **Why one:** the research on choice overload and the project's own learnability gating both say a new player can act on one instruction, not eight.
- **Why from `buildSuggestions`:** it already encodes risk-before-opportunity priority and honest tool availability, so the recommendation inherits that reasoning instead of inventing a second one.

### Filter and search

- A text input filters chips by label, verb and intent; intent chips filter by intent.
- **Why:** once there are 100 verbs, the fastest path for an expert is search, and for a novice it is the filter row showing only what matches.

### Suggestion dedupe (`game/suggestions.ts`)

- Dedupe alert-derived suggestions by enabling tool, not only by pest/weather kind, and cap alerts to one suggestion per tool.
- **Why:** five identical elevator rows are alert fatigue with extra steps; one row per tool keeps the information and removes the noise.
- **Test impact:** existing tests assert specific suggestion ids for pest/herd/market/crew; tool-level dedupe only removes exact duplicates of the same enabling tool, so those remain.

## Explicit non-goals

- No per-action cash price where the engine does not publish one.
- No XP or mechanical reward for acting (`cosmetic only` decision).
- No change to round accounting or the dispatcher; the UI only *describes* the budget.

## Verification

- Unit tests for intent mapping and chip text derivation.
- Existing `game-suggestions` and `game-actions` tests must stay green.
- `astro check` and `biome` clean for the changed files.
