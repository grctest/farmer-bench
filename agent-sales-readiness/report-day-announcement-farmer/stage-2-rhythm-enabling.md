# Stage 2 — Rhythm enabling

The agent must be able to turn the report-day mechanic on and know it is active before relying on it. `enableMarketRhythm` is real and reachable as `manage_markets` `action:'enable'`, but the more important discovery is that every dispatcher session — including the `--seed 1` scripted and AI paths — unconditionally initialises the rhythm seam, so the named "off by default" seam is closed for tool-driven runs. It remains genuinely open for engine-only runs.

## What works

- `enableMarketRhythm` exists, creates `extendedSystems.marketRhythm = { appliedReports: [] }`, and is idempotent (`src/farmbench/engine/market-rhythm.ts#enableMarketRhythm:66-75`). Its only production caller is the tool handler (`src/farmbench/tools/registry/market-rhythm.ts:40-45`), so it is not a dead helper. [[lat.md/events-markets#Market report rhythm]]
- The enabling tool is genuinely exposed: `marketRhythmToolEntries` declares `manage_markets` (domain `markets`, phase `'M/A/E'`) with an `enable` action (`registry/market-rhythm.ts:20-45`), is spread into the canonical registry (`src/farmbench/tools/registry.ts:62,115`), has a closed fallback schema exposing `action`/`crop`/`weightKg`/`species` (`src/farmbench/tools/input-schema-fallbacks.json`, key `manage_markets`; [[lat.md/tool-domains#Schema fallbacks]]), and is not hidden as a placeholder (`registry.ts:493-494,538-540`).
- **Default `--seed 1` dispatcher runs have rhythm on.** `createSession` seeds `marketRhythm` into `run.state` whenever absent (`src/farmbench/runner/dispatcher.ts#createSession:366-377`). `createSession` is used by the scripted driver (`src/farmbench/runner/scripted.ts:102`), the AI attempt path (`src/farmbench/season/attempt.ts:421`), `play`, personas, and lifecycle drivers, and a committed test asserts the initialised shape (`tests/unit/agent-readiness-wave-h.test.ts:305`).
- Observation confirms the state: `buildObservation` publishes `marketReport.enabled` once the seam exists (`src/farmbench/engine/observe.ts:1264-1271`), and the calendar tool echoes live alerts (`registry/market-rhythm.ts:46-54`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **Engine-only runs silently lose the mechanic.** `createRun`/`buildStartingState` never set `marketRhythm` (`src/farmbench/engine/scenario.ts:407-429`), and `advanceMarketRhythmNight` returns state unchanged when the seam is absent (`market-rhythm.ts:83`). Any caller that ticks the engine without first constructing a dispatcher session loses all four report steps with no error, notice, or alert. The docs describe the domain as "optional" ([[lat.md/events-markets#Market report rhythm]]), which is accurate for the engine but misleading for tool-driven runs.
- **The enable action is a no-op in the actual agent path.** Because `createSession` already enabled it, calling `manage_markets` `action:'enable'` merely returns `{enabled:true}` with an unchanged state (`registry/market-rhythm.ts:40-45`). An agent that assumes it must enable the mechanic will waste a call, and one that never enables it still gets the effect — so the tool gives a false impression of causality.
- **Dry-run wrapping is easy to misuse.** `manage_markets` is in the `markets` domain, which is dry-run wrapped (`src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS:191-195`); a `dry_run:true` enable/call previews against cloned state and never persists ([[lat.md/tool-domains#Dry run]]). This is correct behaviour but not obvious from the tool description.

## How to fix

- Choose one owner for enabling: either move the `marketRhythm` initialisation from `createSession` into `createRun`/`buildStartingState` so engine-only and dispatcher runs match, or document explicitly that rhythm is a dispatcher-provided default and have `createSession` assert it.
- Make `manage_markets enable` report `alreadyEnabled` (and the current `appliedReports`) so an agent can verify the seam rather than receive an uninformative `{enabled:true}`.
- Add a startup invariant/notice when a Night tick runs with `marketRhythm` absent, so a silently inert report calendar is visible instead of hidden.

## Evidence

Source-verified: `market-rhythm.ts:66-75,83`; `registry/market-rhythm.ts:20-54`; `registry.ts:62,115,493-494,538-540`; `input-schema-fallbacks.json#manage_markets`; `dispatcher.ts:366-377,1314`; `runner/scripted.ts:102`; `season/attempt.ts:421`; `scenario.ts:407-429`; `observe.ts:1264-1271`; `tests/unit/agent-readiness-wave-h.test.ts:305`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
