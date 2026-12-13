# Stage 1 - Tool exposure

## Contract

The agent reads notices through the public observe surface
(`lat.md/tools.md#Observations`). The tool must be registered, routed and
callable in a fixed-seed run.

## What works (source-verified)

- `get_observation` is a registry entry with `phase: '*'` and no placeholder
  flag (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, entry at
  line 315), assembled into the immutable registry at
  `src/farmbench/tools/registry.ts:85,134`.
- It is provider-visible (`registry.ts#providerVisibleTools:986-989`) and
  read-only by the `get_` rule (`tools/registry-types.ts#isReadOnlyTool:128-131`),
  so it is callable in ordinary and reflection phases.
- The handler calls `buildObservation` (`registry/observe.ts:337`), which is
  where `notices`, `noticeCount`, `noticesDropped` and `actionableNotices` are
  produced (`engine/observe.ts:3683-3686`, from
  `engine/observe-views.ts#buildObservationTail`).
- The dispatcher passes the run seed to the tool context
  (`runner/dispatcher.ts:630,1464`), so a `get_observation` call sees the same
  seeded view as the rest of the engine.

## What is broken or missing

- The tool description does not advertise `mode:'delta'` or
  `includeProvenanceGapReport` (see the observation-surface audit F-10), and
  delta mode does not carry notice *content* changes beyond added/changed/
  removed notice records (`observe.ts#ObservationDelta:2934-2936`).
- The inline observation used by the provider loop is built by
  `providers/prompt.ts#buildDayPrompt` (line 520), not by this tool, and re-trims
  notices (Stage 3, N-01).

## Evidence

| Claim | Source |
| --- | --- |
| Registered, phase `*` | `tools/registry/observe.ts:311-360` |
| In global registry | `tools/registry.ts:85,134` |
| Notice fields produced | `engine/observe.ts:3683-3686`; `observe-views.ts:4526-4576` |
| Seed in tool context | `runner/dispatcher.ts:630,1464` |

Runtime callability: **not re-probed**.
