# Stage 2 — Tool exposure

The agent must be able to discover `sell_spot` on the public tool surface and have the dispatcher route its call to a real handler in a fixed-seed run. Exposure is healthy: the tool is declared in the canonical markets domain entry array, assembled into `TOOL_REGISTRY`, phase-gated to interaction phases, and invoked by the normal dispatcher path. The one fixed-seed probe that ran completed 1460 ticks, but it used the no-op driver, so it confirms dispatcher plumbing rather than a `sell_spot` invocation.

## What works

- `sell_spot` is declared in `src/farmbench/tools/registry/markets.ts#marketsToolEntries` at `:156-165` with `domain: 'markets'`, `action: 'sell_spot'`, `phase: 'E'` and a description that states the price is engine-controlled. [[lat.md/tool-catalog#Markets and logistics]]
- `marketsToolEntries` is imported and spread into `orderedTools` (`src/farmbench/tools/registry.ts:63,109-120`), which becomes the immutable, uniqueness-checked `TOOL_REGISTRY` (`registry.ts:359-420`); `listTools`/`toolsForPhase` expose it (`registry.ts:447-452,428-444`).
- The dispatcher resolves the name with `findTool` (`src/farmbench/runner/dispatcher.ts:937-964`), validates arguments (`dispatcher.ts:1161-1171`) and calls `tool.invoke(session.run.state, normalizeToolArgKeys(args), …)` (`dispatcher.ts:1306-1318`), committing the returned state wholesale (`dispatcher.ts:1368-1388`). The handler's mutations therefore persist.
- `sell_spot` is not availability-gated behind a domain predicate (its entry has no `available` field, unlike livestock mutation tools), so it is present as soon as a graded lot exists. [[lat.md/tool-domains#Registry groups]]
- Fixed-seed probe: `bun run farmbench run --seed 1` completed with `steps: 1460`, `finalHash 21cf24d5…`, `navCents 20052656` in 3 seconds. The no-op driver advances the phase clock through the dispatcher but does not sell. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- The probe exercised only `noop_loop`. A dispatcher probe that actually invokes `sell_spot` with `lotId`/`crop`/`quantity` was not run under the one-probe limit; sale settlement is established from source and the committed baseline instead. This is an evidence-scope limitation, not a code defect.
- The tool is phase-`E` only. An agent that waits until reflection or night cannot sell; `PHASE_NOT_ALLOWED` is enforced at the dispatcher boundary (`dispatcher.ts:1012,1110,1192`), so an agent must plan the evening window. This is correct behaviour but must be learned from the schema/description, which the observation does not surface (F-04).
- `sell_spot` lives in the `markets` domain, which is one of `DRY_RUN_DOMAINS` (`src/farmbench/tools/registry.ts` consumer of `dry-run.ts`; [[lat.md/tool-domains#Dry run]]), so `dry_run` previews are available — but the sale result's `priceCentsPerUnit`/`effectivePriceCentsPerUnit` (`markets.ts:658-659`) are produced from preview state and must not be mistaken for a committed settlement.

## How to fix

- Run a second, explicitly scoped probe when runtime permits: `bun run farmbench run --driver scripted_farm_year --seed 1`, and record the `sell_spot` result envelope (`code`, `frictionCents`, `netRevenueCents`) rather than only terminal NAV.
- Surface the phase window and enabling tool in the observation opportunity (F-04), so an agent does not discover the `E` gate by rejection.
- No registration or routing change is needed for `sell_spot` itself.

## Evidence

Source-verified: `tools/registry/markets.ts:156-165`; `tools/registry.ts:63,109-120,359-420,428-452`; `runner/dispatcher.ts:937-964,1161-1171,1306-1318,1368-1388`; `runner/scripted.ts:604-609`. Probe outcome recorded verbatim in the folder README. [[lat.md/agent-readiness]] [[lat.md/validity-evidence#Baselines]]
