# Verification — NPC-competitor benchmark farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b170eff` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `events-markets.md#Supply shocks and competitors`, `scoring.md`, `marketing-channels.md#Elevator and freight`, `runner-internals.md`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F109-01, F109-02 and checked non-findings. |
| committed-artifact | `lat.md` closure notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier audit folders, leads only. |

## Recorded persona parameters

Seed `7`, ruleset `standard`, opening `default crop farm with catalog competitor arena`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed run.

## Source-level checks establishing findings

- F109-01: `shareArenaCapacity` has no caller outside `validity/competitors.ts`; no live gate reads `npcContractorCapacityPct` to reduce agent capacity.
- F109-02: engine table at `competitor-arena.ts:35` is `2/3/5`; runner table at `runner/competitors.ts:85` is `1/2/4`; live wiring uses the engine, validity evidence uses the runner.

## Limits

Source reasoning establishes the two findings and the live elevator-contention wiring; it cannot prove a seeded arena run produces a beatable benchmark or that contention behaves correctly at runtime. Economic verdict: **Not verifiable**.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `shareArenaCapacity` (live caller at `advanced-systems.ts:2053`), `DAILY_RETURN_BPS` (two tables), `competitorQueueBuForDay`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
