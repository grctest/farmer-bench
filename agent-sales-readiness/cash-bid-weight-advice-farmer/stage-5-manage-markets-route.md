# Stage 5 — Manage-markets route

The suspected "routes do not exist" seam is **disproved**: `src/farmbench/tools/registry/market-rhythm.ts` defines a single `manage_markets` tool with a four-way dispatcher (`enable`, `calendar`, `bid`, `weight`), and it is assembled into the canonical registry. The routes return real, correctly-shaped data and accept real arguments through fallback schemas. They do not, however, mutate sale state or expose any sell action — so working routes still stop short of the persona's goal.

## What works

- `marketRhythmToolEntries` defines one `OrderedToolDefinition` at order 114.0 with `name:'manage_markets'`, `domain:'markets'`, `phase:'M/A/E'` (`src/farmbench/tools/registry/market-rhythm.ts:20-29`), spread into `TOOL_REGISTRY` exactly once (`src/farmbench/tools/registry.ts:62,115`). The earlier schema-only duplicate was deleted; there is no shadowing registration. [[lat.md/tool-domains#Registry groups]]
- `action=bid` returns `cashBidCents(state, crop, seed)` with crop aliases `crop`/`cropId`/`crop_id` (`src/farmbench/tools/registry/market-rhythm.ts:55-62`); `action=weight` normalizes species aliases, validates, and spreads `weightClassAdvice` into the result (`:63-96`). `action=enable` calls `enableMarketRhythm` and returns `{enabled:true}` (`:40-45`); `action=calendar` returns `MARKET_REPORTS` plus alert ids (`:46-54`).
- Fallback schemas advertise `action`, `crop`, `cropId`, `crop_id`, `species`, `weightKg` for `manage_markets` (`src/farmbench/tools/input-schema-fallbacks.json`, consumed by `toolArgSchema`/`fallbackArgKeysFor` in `src/farmbench/tools/input-schema-fallbacks.ts:240-253`), so a native tool-caller can send real arguments rather than only `action`. [[lat.md/tool-domains#Schema fallbacks]]
- The committed dispatcher test proves `manage_markets action=calendar` is reachable from a `createSession`/`invokeTool` run (`tests/unit/engine/market-rhythm.test.ts:105-111`), and a tool-registry test reads the same entry (`tests/unit/engine/cow-cluster-p1-fixes.test.ts:180`).

## What is broken or missing for an AI agent

- **No route mutates sale state.** Every branch returns the input `state` unchanged or the result of `enableMarketRhythm` (`src/farmbench/tools/registry/market-rhythm.ts:40-99`). There is no `action:'sell'`, no lot/herd binding, and no call into `sellSpotLot` ([[src/farmbench/engine/markets.ts#sellSpotLot:376]]). The routes are pure advisory reads plus an opt-in flag.
- **`action=enable` is redundant in dispatcher runs.** `createSession` already seeds `extendedSystems.marketRhythm` (`src/farmbench/runner/dispatcher.ts:366-377`), so the advertised "opt in" action is a no-op for the very runs the agent plays; engine-only runs still lack the seam, so behaviour differs by caller ([[lat.md/events-markets#Market report rhythm]]).
- **No price/quantity plumbing on the signal routes.** The fallback key set has no `lotId`, `quantity`, or `herdId` for `manage_markets` (`src/farmbench/tools/input-schema-fallbacks.json`), so the tool cannot return a ready-to-call sale argument set.
- **No `settle_elevator` fallback.** The crop-sale redirect names `['sell_spot','settle_elevator']` (`src/farmbench/tools/registry/markets.ts:1095-1104`), but no tool with that name is registered (the only `settle_*` tools are unrelated). An agent following the advertised second option will hit an unknown-tool result.

## How to fix

1. Add `action:'sell_signal'` to `marketRhythmToolEntries` that accepts `lotId`/`herdId` and `quantity`, calls `cashBidCents`/`weightClassAdvice` for its quote, and invokes the existing engine sale path, returning `enablingTool` plus the exact arguments used.
2. Remove or clearly mark `action=enable` as idempotent for dispatcher runs, and move seam initialisation into `createRun`/`buildStartingState` so engine-only runs agree.
3. Add `lotId`, `quantity`, and `herdId` to the `manage_markets` fallback keys, and either register `settle_elevator` as a real alias of the elevator settlement path or remove it from the redirect and lifecycle chain (`src/farmbench/engine/lifecycle-chains.ts:152`).

## Evidence

- `src/farmbench/tools/registry/market-rhythm.ts:20-103`; `src/farmbench/tools/registry.ts:62,115`; `src/farmbench/tools/input-schema-fallbacks.json` and `src/farmbench/tools/input-schema-fallbacks.ts:240-253`; `src/farmbench/runner/dispatcher.ts:366-377`; `src/farmbench/tools/registry/markets.ts:1095-1104`; `src/farmbench/engine/lifecycle-chains.ts:152`; `tests/unit/engine/market-rhythm.test.ts:105-111`; `tests/unit/engine/cow-cluster-p1-fixes.test.ts:180`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
