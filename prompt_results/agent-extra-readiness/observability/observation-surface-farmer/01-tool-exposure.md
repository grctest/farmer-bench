# 01 — Tool exposure

## Contract

`lat.md/tools.md#Observations` says the compact agent views expose farm truth
without hidden state, including `readiness` and `pendingInputs`, and that
`readiness` reports employed hands plus per-herd care-due reasons.
`lat.md/tools.md#Tool contracts and perception` adds that an agent must be able
to express every documented action through one schema/tool-name authority and
that published enabling hints must resolve to live tools.
`lat.md/runner-internals.md#Observation and result caching` names
`buildObservation` as the assembly point for the `Observation` object.

## What works

- `get_observation` is registered in the tool registry:
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (entry
  `name: 'get_observation'`, `phase: '*'`, no `available` predicate).
  The registry includes it via `src/farmbench/tools/registry.ts` (name list at
  `src/farmbench/tools/registry.ts:227`).
- The dispatcher routes it without a special case; the probe called it through
  `createSession` + `invokeTool` on seed 1 and received `ok: true, code: 'OK'`
  with a full payload (probe 01).
- `get_observation` also returns provenance helpers alongside the observation
  (`stateHash`, `navBasis`, `evidenceStatusSummary`) from
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`.
- The prompt builder reaches the same assembly point through
  `src/farmbench/providers/prompt.ts#buildDayPrompt` →
  `cachedObservation` → `buildObservation`, so the agent sees an observation
  both in-prompt and on demand.
- Invocation is always allowed in every phase and on the opening state:
  probe 01 returned 62 top-level keys from `get_observation` at day 1, morning,
  tick 0 (seed 1).

## What is broken or missing for an AI agent

1. **The tool path ignores the run's loaded catalog bundle (medium).**
   `observeToolEntries` at `src/farmbench/tools/registry/observe.ts:335`
   spreads only `includeYesterday`, `seed` and `systemNames` into
   `buildObservation`. `buildObservation` then calls
   `bindObservationCatalog(options.catalog)` with `undefined`, which resets the
   module-level binding (`src/farmbench/engine/observe-views.ts#bindObservationCatalog`)
   to the shipped JSON fallback. The dispatcher *does* put the run catalog on
   the tool context (`src/farmbench/runner/dispatcher.ts:1578`, `catalog:
   session.run.catalog`), but the observe tool never forwards it. A run using a
   custom bundle therefore sees shipped certification/market/grain-handling rows
   from `get_observation`, while the prompt path can see the bound bundle.
   This contradicts the guarantee in `lat.md/tools.md#Observations` that
   `ObservationOptions.catalog` binds catalog-backed views to the run's bundle.
2. **The registry does not use the same observation options as the prompt.**
   The prompt path passes `rounds`, `transcript` and `navCents`
   (`src/farmbench/providers/prompt.ts:537`); `get_observation` does not.
   `rounds` is patched back in by the dispatcher
   (`src/farmbench/tools/tool-codes.ts#withObservationRounds`, called at
   `src/farmbench/runner/dispatcher.ts:1685`), so the agent sees its round
   budget. The current day's transcript and precomputed NAV are still absent
   from the tool payload, so the observation tool and the prompt-injected
   observation expose different shapes.
3. **No dedicated observation tool exists for phase progression.** Tool exposure
   for advancing to the next observation is via `end_phase` / `end_day` /
   `advance_one_day` (`src/farmbench/tools/registry/clock.ts`), which are
   registered, but they are separate from the observe surface. Not a defect,
   noted because the prompt asks for the whole loop to be reachable.

## How to fix

- In `src/farmbench/tools/registry/observe.ts#observeToolEntries` pass
  `catalog: context?.catalog` (and, when the session supplies them,
  `rounds`, `transcript`, `navCents`) into `buildObservation`:
  ```ts
  ...buildObservation(state, {
    ...(context?.catalog === undefined ? {} : { catalog: context.catalog }),
    ...(context?.rounds === undefined ? {} : { rounds: context.rounds }),
    ...(context?.transcript === undefined ? {} : { transcript: context.transcript }),
    ...(context?.navCents === undefined ? {} : { navCents: context.navCents }),
    ...
  })
  ```
  Then ensure `buildObservation` never calls `bindObservationCatalog(undefined)`
  when a previous call bound a bundle (or make the binding scoped to the call,
  not module-global).
- Keep `get_observation` on the same options contract as `buildDayPrompt` so
  the tool and the prompt cannot disagree.

## Evidence

| Claim | Evidence |
|---|---|
| Tool is registered with `phase: '*'` and no availability gate | `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/tools/registry.ts:227` |
| Tool is callable on seed 1 and returns an observation | `probes/probe-01-start-surface.seed1.out` (`toolOk: true`, 62 keys) |
| Dispatcher passes catalog on context but observe tool drops it | `src/farmbench/runner/dispatcher.ts:1578`; `src/farmbench/tools/registry/observe.ts` `buildObservation` call |
| Agent can advance a phase and read a fresh observation | `probes/probe-05-phase-loop.seed1.out` |

Evidence classes: `source-verified` for the registry/caller chain;
`runtime-probed` for callability and phase refresh.
