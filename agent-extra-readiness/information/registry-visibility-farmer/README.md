# Registry-visibility farmer — readiness audit index

Scope: one narrow systems lens — **does phase/state gating keep information-tool discovery consistent with what the registry declares and the dispatcher allows?** The audit runs a fixed `--seed 1` season through `createRun → createSession → invokeTool` plus the public prompt/schema projection, compares the registry declaration, `availableToolsForState`, `providerVisibleTools`, the `Available tools:` prompt line, native tool schemas, live invocation, canonical-alias handling, phase transitions, and settlement effect for `get_info_network` and `scout_field_visit`. It does not audit broad farm profitability, unrelated tech trees, or farmer home/succession life.

## Probe setup

All observed results were produced by running TypeScript probes against the live `src/` tree with Bun (project declares Bun ≥ 1.3.14; workspace bun 1.4.4 via `/workspace/.tools/bun`). Every probe exported `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-13` to avoid cross-run lock conflicts. No live model provider was invoked. No report value was hand-authored: every number below comes from a probe run whose raw JSON is kept under `probes/`.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Smoke | `export PATH=/workspace/.tools:$PATH; FARMBENCH_DATA_DIR=… bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, final `phase: morning` day 2, state hash `e4f7b0d0…` |
| Visibility (4 phases) | `bun …/probes/probe-visibility.ts` | registry 403; available 390/390/392/164; text line capped at 200; both info tools **absent** from `Available tools:` in morning/afternoon/evening, present at night; native schemas include both in all 4 phases; `get_info_network` `ok:true` in all 4; `scout_field_visit` `ok:true` in 3 phases, `ok:false` at night |
| Envelopes / reflection | `bun …/probes/probe-envelopes.ts` | night `scout` rejected `code: PHASE_NOT_ALLOWED`, envelope still lists it in `availableTools`; next-morning retry `ok:true` (no stale lock); `get_observation` has no available-tools key; reflection hides `scout_field_visit` consistently |
| Scouting store | `bun …/probes/probe-scouting-store.ts` | `scout_field_visit` cash 10,000,000 → 9,997,500; field scouting history 0 → 1; `get_info_network` shows 1 scouting entry |
| Treatment / decision | `bun …/probes/probe-treatment.ts` | written field observation keys `[day,id,pressure,source,uncertainty,yearIndex]`, `hasTreatment:false` |

Note: `probe-scouting-store.ts` was temporarily blocked by a transient `src/farmbench/engine/soil-grading.ts` parse error introduced by a parallel agent; it was re-run successfully after that agent repaired the file. No `src/` file was modified by this audit.

## Stage documents

1. [Registry declaration](01-registry-declaration.md) — where `TOOL_REGISTRY` declares the two info tools and for which phases.
2. [State gating](02-state-gating.md) — `availableToolsForState` filtered by phase and farm state.
3. [Provider view](03-provider-view.md) — `providerVisibleTools` and native schema projection.
4. [Discovery](04-discovery.md) — the `Available tools:` line and native schemas as the agent's discovery surface.
5. [Invocation](05-invocation.md) — `invokeTool` envelopes for the two info tools across phases.
6. [Canonical alias](06-canonical-alias.md) — `canonicalToolCode` and the absence of tool-name alias resolution.
7. [Phase transition](07-phase-transition.md) — night→morning reopening and stale-lock behavior.
8. [Evidence and settlement](08-evidence-and-settlement.md) — real state mutation vs notice-only, and whether information changes a decision.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — `providers/prompt.ts#visibleToolNames` caps the `Available tools:` line at 200 names, dropping both callable info tools in morning/afternoon/evening while native schemas carry them.
2. **High** — `scout_field_visit` is declared `phase:'*'`, advertised in night discovery, but `invokeToolCore` rejects it with `PHASE_NOT_ALLOWED` at night.
3. **Medium** — `canonicalToolCode` is documented but has no live production caller, and it normalizes result codes, not tool-name aliases.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (no `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`). Primary anchors: `lat.md/tool-domains.md#Registry groups`, `lat.md/tool-domains.md#Result codes`, `lat.md/public-api.md#Tool envelopes`, `lat.md/cli-and-operations.md#Command surface`, `lat.md/tools.md#Tool registry`, `lat.md/tools.md#Observations`, `lat.md/providers.md#Prompt module`, `lat.md/simulation.md#Phase clock`, `lat.md/information-programs.md#Information, programs, and insurance`, `lat.md/precision-agronomy.md#Scouting`, `lat.md/error-model.md#Tool result codes`, `lat.md/agent-readiness.md#Agent readiness audits`.
