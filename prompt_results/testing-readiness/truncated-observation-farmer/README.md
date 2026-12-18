# Truncated-observation farmer - re-run report

Prompt: `prompts/testing_prompts/46-truncated-observation-farmer.md`
Scope: perception under prompt truncation - alert ceiling, 200-name tool budget,
25-notice cap, 12,000-character budget / 4,000-character floor, reachability.
Re-run against current source on 2026-12-18, seed `1`.

## Verdict

**Pass on the load-bearing contract, with gaps in the notice slice and the
floor cut.** Critical/high alerts are severity-ranked before any cap, their
enabling tools lead the 200-name slice, and the floor payload retains a buried
critical alert together with its remedy. The gaps are: the prompt-side notice
cap keeps an id-sorted tail rather than actionable/newest notices, the
character-floor cut can slice a tool name in half, and one piece of
reduced-observability evidence is computed but not persisted for replay.

- Findings: 1 Medium, 3 Low, 1 Info.
- Technical result: truncation is a live, testable function; the documented
  ceilings hold; reachability of critical remedies holds.
- Economic result: **not applicable** - this is a perception test, not a
  production strategy. No scored run was made, so no NAV effect is claimed.

## Evidence posture

Every conclusion below is derived from current source, plus three cheap,
targeted probes that drive `createRun({seed:'1'})`, `createSession` and
`buildDayPrompt` directly (no model provider, no test suite, no full year).
Labels used: `source-verified (file:line)`, `runtime-probed`, `historical`.

## Documents

| File | Surface |
| --- | --- |
| [01-alert-ceiling-and-ranking.md](01-alert-ceiling-and-ranking.md) | Severity ranking, 25-alert cap, 8-alert deadline floor, dropped-critical evidence |
| [02-tool-name-budget.md](02-tool-name-budget.md) | The 200-name text slice and enabling-tool priority |
| [03-notice-cap-and-character-floor.md](03-notice-cap-and-character-floor.md) | 25-notice cap, 12,000-char budget, 4,000-char floor, mid-token cut |
| [04-reachability-and-replay-evidence.md](04-reachability-and-replay-evidence.md) | Floor payload, `PromptWindow` fields, transcript/replay evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | What was verified, what was not, commands used |

## Key sources

- `lat.md/providers.md#Agent observability`, `#Prompt module`
- `lat.md/tools.md#Observations`
- `lat.md/tool-domains.md#Result codes`
- `lat.md/runner-internals.md#Turn transcripts`
- `src/farmbench/providers/prompt.ts#buildDayPrompt`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-views.ts#buildObservationTail`
- `src/farmbench/tools/registry.ts#availableToolsForState`
- `src/farmbench/runner/observability.ts#applyObservability`
