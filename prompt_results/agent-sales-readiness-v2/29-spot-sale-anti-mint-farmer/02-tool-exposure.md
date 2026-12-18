# Stage 2 — Tool exposure: is `sell_spot` registered, routed and callable?

## Stage map

The persona can only sell through the public tool surface, so `sell_spot` must exist exactly once,
be advertised in a phase the agent can act in, survive the state filter, and be dispatched to the
handler that posts settlement.

Relevant `lat.md` design docs:

- `lat.md/tools.md` → Tool registry, Dispatcher sessions.
- `lat.md/tool-domains.md` → Registry groups, Dry run.
- `lat.md/tool-catalog.md` → Markets and logistics.
- `lat.md/providers.md` → Prompt module (200-name text slice vs native schemas).

## Trace

1. **Definition.** `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
   (markets-tool-sell-spot.ts:124–133):
   `name: 'sell_spot'`, `domain: 'markets'`, `action: 'sell_spot'`, `phase: 'E'`, no `available`
   predicate, no `prerequisite`, not a placeholder, `readOnly` absent (mutation).
2. **Assembly.** Spread into `marketsToolEntries` (`src/farmbench/tools/registry/markets.ts`:292–293),
   then into the single ordered list in `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, line 844,
   with `...marketsToolEntries` at line 169). `TOOL_BY_NAME` (registry.ts:908–917) throws on a
   duplicate, so there is exactly one registration.
3. **Phase index.** `TOOLS_BY_PHASE` (registry.ts:983–999) indexes `sell_spot` only under `evening`.
   `availableToolsForState` (registry.ts:1054–1088) applies the phase list, `available`,
   `prerequisite`, external-labour and livestock-only filters; `sell_spot` has none, so it is
   advertised whenever the evening phase is active.
4. **Dispatcher.** `src/farmbench/runner/dispatcher.ts#invokeToolCore` (dispatcher.ts:1084)
   resolves it with `findTool(name)` (dispatcher.ts:1146 → registry.ts:1002–1006), applies the phase
   guard (dispatcher.ts:1178–1192, `PHASE_NOT_ALLOWED` with `enablingTool: 'advance_one_day'`), then
   validates and invokes. Identical calls replay from the content-addressed idempotency map
   (dispatcher.ts:921–924, :1039–1069), so a retried sale cannot post twice.
5. **Dry run.** `markets` is in `DRY_RUN_DOMAINS` (registry.ts:235–247), so `sell_spot` is wrapped by
   `withDryRunEntries` and accepts `dry_run`, which executes on a cloned state and commits nothing
   (`src/farmbench/tools/dry-run.ts#invokeDryRun`).

## What works

- Exactly one registration, no duplicate, phase `'E'`, no hidden state gate. In a fixed-seed run the
  evening phase is reached 365 times, so the tool is callable every day of the season.
- The dispatcher path is the same one used by scripted runs and human play; there is no second
  routing authority.
- Dry-run is available, which lets the persona preview a sale before committing a round.
- Idempotent replay protects against duplicate settlement within a round.

## What is broken or missing for an AI agent

- **Evening-only is a hard scheduling constraint.** `phase: 'E'` means the agent must hold every sale
  for the evening phase, and night is non-interactive (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`,
  enforced by `invokeToolCore`:1243–1262). This is documented and intended, but a 365-day persona
  must batch its market reads and sales into one phase per day; a missed evening costs a day.
- **No availability predicate.** The tool is advertised in every evening even when the farm holds no
  saleable lot; the handler then returns `INVALID_SALE`/`UNKNOWN_LOT`. This is noise, not a dead end.
- **Text-prompt slice is not guaranteed to name it.** `src/farmbench/providers/prompt.ts#visibleToolNames`
  caps the text list at 200 names, so `sell_spot` may not appear in the plain-text list on a busy
  farm. Native tool schemas carry the full surface (`providerToolsForSession`), and the prompt's
  evening cheat-sheet explicitly reminds the agent about `sell_spot`
  (`src/farmbench/providers/prompt.ts#buildDayPrompt`), so the capability is still discoverable.

## Fixes

- Optional: add an `available` predicate (`state.inventory.some(l => l.quantity > 0)`) to keep the
  evening list clean. Keep the phase and name unchanged.
- No change needed for routing; the chain `sellSpotToolEntries → marketsToolEntries → TOOL_REGISTRY →
  findTool → invokeToolCore` is complete.

## Stage verdict

**Pass.** `sell_spot` is exposed, phase-reachable, state-reachable and dispatched to a real handler.
