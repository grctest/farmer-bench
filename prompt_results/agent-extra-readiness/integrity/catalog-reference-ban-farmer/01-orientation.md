# 01 — Orientation

**Question:** do observation tools surface stored catalog ids distinctly from catalog definitions?

**Evidence class:** `runtime-probed` (`seed 1`) + `source-verified`.

## What the agent sees

- `get_observation` is the read-only orientation tool; it runs `buildObservation`
  (`src/farmbench/engine/observe.ts#buildObservation`, live callers:
  `src/farmbench/runner/play.ts:176`, `src/farmbench/runner/delegation.ts:123`,
  `src/farmbench/validity/performance.ts:188`, and the registry entry reached from
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`).
- Catalog **definitions** are read through their own tools (`get_crop_guide`,
  `get_market_prices`, `get_seed_population_guide`, …) which re-read the catalog
  bundle (`context.catalog.*`) rather than state. State carries only the copied
  ids that refer to those definitions.

### Seed-1 probe

```
bun /tmp/catprobe/probe8.ts   # createRun({seed:'1'}) -> createSession -> invokeTool(get_observation)
```

- observation payload: 100,623 bytes, `ok: true`.
- contains `"cropId"` 3 times, e.g. the saleable-lot row
  `{"lotId":"L-001","cropId":"diesel","quantity":1000,"unit":"L",...}` — an id string,
  never a crop definition.
- contains none of the catalog definition keys (`gdd`, `base_price`,
  `to_maturity_c_days`).
- `sharedCatalogReferences(obs.data, run.catalog)` → `0`.
- the observation also lists `availableTools` (the enabling tools), and
  `get_observation` accepts `includeProvenanceGapReport` for the register view.

### Field-state id sample

The run's own field row surfaced through the same observation is an id-bearing
record: `{"id":"F-001","acres":40,"evidenceStatus":"untracked",...}` — no
embedded catalog row.

## What works

- Orientation separates catalog **ids in state** from catalog **definitions**
  cleanly: observation carries `id`/`cropId` strings, tool guidance carries the
  definition data, and the observation payload shares no object identity with
  the catalog bundle.

## What is missing / notes

- No observation field publishes the running catalog hash to the agent. The hash
  travels on the run record (`run.catalogHash`) and `get_validity_status`
  reports catalog-provenance counts, but an agent cannot read "which catalog
  version am I running" through a state read. Recorded as an observation, not a
  violation of this lens (see `06-serialization.md` / `findings-and-fixes.md`).

## Status

- Runtime probe: performed (seed 1, 2.7 s)
- Outcome: **works** — ids surfaced, definitions separate, 0 shared references
