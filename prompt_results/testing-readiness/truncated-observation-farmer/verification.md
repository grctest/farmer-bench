# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. **Runtime not re-probed:** no model provider, test suite,
check chain or `lat` CLI was run. All conclusions are source reading plus the
committed design docs.

## What was verified

- `alertPriority` ignores `critical` and ranks it last
  (`observe-alerts.ts:3518-3523`); `critical` is really emitted
  (`zone-observability.ts:686,701`).
- Alert ordering is consumed by `observe.ts:3516-3519`,
  `prompt.ts:280-283`, `prompt.ts:339-343`.
- The 25-alert trim keeps the ranked head plus a deadline floor
  (`prompt.ts:696-734`).
- `truncatePromptToFloor` retains dropped critical ids/enabling tools and only
  returns `null` on genuine overflow (`prompt.ts:373-479`).
- `visibleToolNames` caps at 200 and only emits available, non-placeholder names
  (`prompt.ts:322-366`; `dispatcher.ts:1612-1636`; `registry.ts:747-771`).
- The prompt notice trim is `slice(-25)` (`prompt.ts:688-695`) while the
  observation notice cap is actionable-first (`observe-views.ts:3508-3542`).
- The session passes the 4,000-character floor (`session.ts:256,400,570-590`).

## What was not verified

- No prompt was actually built against a live noisy state, so the interaction of
  `critical` ranking with a real 200-tool list is reasoned from source, not
  measured.
- No replay/transcript round-trip was executed.
- `MAX_PROMPT_TOOL_NAMES` link resolvability under `lat check` was not run (CLI
  not run per brief); absence of `export` is source-verified.

## rg queries used

- `severity: 'critical'` over `src/farmbench` (2 hits, both zone-observability).
- `export function alertPriority|export function byId` in `observe-alerts.ts`.
- `export function availableToolsForState|export function availableTools|export function providerVisibleTools`.
- `minPromptChars|MIN_USABLE_PROMPT_CHARS|buildDayPrompt|preserveDecisionSections` in `session.ts`.
- `export function buildObservation|alerts:|deadlines|sort\(` in `observe.ts`.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | 6 findings |
| committed-artifact | design docs only |
| runtime-probed | 0 |
| historical | 0 |

## Verdict

Partially functional. 1 High, 1 Medium, 4 Low (F46-1..F46-6; three Low are
reference/API hygiene, one is a behavior default).
