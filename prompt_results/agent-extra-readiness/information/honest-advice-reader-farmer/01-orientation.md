# 01 — Orientation

## Scope

Do `buildObservation` and the info reads surface the published advice sources and the enabling `get_advice` tool **before any request**?

## What the docs promise

- `lat.md/tools.md` says advice reads inside the two-day expiry window surface as observation alerts naming `get_advice`, and that `buildObservation` projects one agent-visible observation.
- `lat.md/information-programs.md#Advice and rumours` says `get_advice` publishes those alerts beside the read.
- The published source catalog is `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:51`).

## What the code does

- `buildObservation` (`src/farmbench/engine/observe.ts:5509`) builds the `info` slice only when `state.extendedSystems.infoNetwork` already exists:
  - gate: `src/farmbench/engine/observe.ts:5630-5634` (`infoNetwork === undefined ? undefined : ...`, with `adviceSources` at `:5730` and `enablingTool: 'get_advice'` at `:5838`);
  - slice is attached at `src/farmbench/engine/observe.ts:6017`.
- A fresh seed-1 run has `state.extendedSystems` = `{ wellbeing, infrastructure }` only; `infoNetwork` is created lazily by the first `get_advice` call.
- Tool availability is separate from observation: `availableTools(session)` already includes `get_advice` at day 1 (`520` tools total).

## Fixed-seed evidence (`--seed 1`, dispatcher)

Probe: `bun /tmp/probe-advice-seed1b.ts` (fresh `createRun({seed:'1'})` + `createSession`).

| Observation | Observed |
|---|---|
| `get_observation` before any `get_advice` | `data.info === undefined`; no `adviceSources`, no `enablingTool` |
| `get_observation` before any `get_advice` | `data.rumours` present (7 items) |
| `availableTools(session)` before any call | includes `get_advice` |
| `get_observation` after one `get_advice` | `info.enablingTool = "get_advice"`, 8 sources, 5 reads |

The same day-`get_advice` tool is also announced in the generated schema (`src/farmbench/tools/registry.ts:58,145,223`) and schema fallbacks (`src/farmbench/tools/input-schema-fallbacks.ts:190,1559`).

## Verdict for this stage

**Partially working.** The enabling tool is reachable and the source catalog appears as soon as the agent calls `get_advice` (or `get_observation` after that), but the initial `buildObservation` does **not** surface the advice source catalog or the `enablingTool: 'get_advice'` hint. An agent that only reads `get_observation` before acting sees rumours but not the advice surface.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 dispatcher probe)
- Outcome: **partial finding** — initial observation omits the advice surface (see `findings-and-fixes.md` F3).

## Fix

- In `buildObservation` (`src/farmbench/engine/observe.ts:5630-5634`), always emit the published `adviceSources` catalog and `enablingTool: 'get_advice'` even when `infoNetwork` is undefined (initialize the seam or project the static catalog without state), so an agent can discover the eight sources before its first paid read.
