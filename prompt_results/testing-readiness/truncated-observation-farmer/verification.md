# Verification - truncated-observation farmer

## Verified

- Read the prompt, `lat.md/providers.md`, `lat.md/tools.md`,
  `lat.md/runner-internals.md`, `lat.md/tool-domains.md` (registry/result-code
  sections) and the root `README.md`.
- Read `providers/prompt.ts` in full, plus the relevant parts of
  `engine/observe.ts` (`buildObservation`, observation types),
  `engine/observe-views.ts` (notice assembly), `engine/observe-alerts.ts`
  (`alertPriority`, `byId`), `runner/observability.ts` (full),
  `tools/registry.ts` (`availableToolsForState`, tool counts) and
  `providers/session.ts` (window evidence and context discovery).
- Runtime probes on seed 1, no live provider, no test suite:
  - `buildDayPrompt` with a synthetic 60-high-alert flood;
  - `buildDayPrompt` with 130 synthetic notices;
  - `buildDayPrompt` at 4,000/6,000/8,000/12,000 chars with
    `minPromptChars: 4000`, inspecting the cut point and tool list.
- Counted the live registry: 517 tools, 524 provider-visible, 511 admitted in a
  morning session.

## Not verified

- The deadline-floor branch was not runtime-probed; no deadline-bearing alert
  was synthesised. It is `source-verified` at `prompt.ts:718-726`.
- The `unobservableCriticalAlerts` path was not runtime-probed; it is
  `source-verified` from `prompt.ts:545-561`.
- No scored simulation, no full-year run, no provider day: outside the scope of
  this perception test.

## Commands used

```sh
cd /workspace/farmer-bench
bun -e 'import { TOOL_REGISTRY, providerVisibleTools, toolsForPhase } from "./src/farmbench/tools/registry.ts"; ...'
bun /tmp/opencode/probe46.ts    # 130 notices + 40 alerts, default budget
bun /tmp/opencode/probe46b.ts   # 60 high alerts, default budget and floor
bun /tmp/opencode/probe46c.ts   # budget ladder 4k/6k/8k/12k
bun /tmp/opencode/probe46d.ts   # cut-point inspection at 4k
```

No source, test, catalog, configuration or `lat.md` file was modified.
