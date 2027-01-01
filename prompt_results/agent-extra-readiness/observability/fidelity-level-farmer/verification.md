# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, with fixed-seed dispatcher/transform probes (`--seed 1`).

## Source symbol and live-caller verification

| Anchor | File present | Symbol present | Live caller(s) |
|---|---|---|---|
| `src/farmbench/runner/observability.ts#applyObservability` | yes | yes | `dispatcher-transcript.ts#observationWithSessionContext`; `providers/prompt.ts#buildDayPrompt`; `runner/play.ts#playBriefing` |
| `src/farmbench/runner/observability.ts#applyAgentObservability` | yes | yes | `dispatcher-transcript.ts#observationWithSessionContext` (non-`get_observation` read-only tools) |
| `src/farmbench/runner/observability.ts#observabilityReportKey` | yes | yes | internal: `applyObservability`, `applyAgentObservability` (published value has no external consumer → F-06) |
| `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS` | yes | yes | `isObservabilityLevel`, `cli/commands/play.ts`, `state/invariants-advanced-systems.ts` |
| `src/farmbench/runner/observability.ts#parseObservabilityLevel` | yes | yes | `dispatcher.ts#createSession` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts`, `providers/prompt.ts`, `validity/performance.ts`, etc. |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_observation`) | yes | yes | `tools/registry.ts#TOOL_REGISTRY` → dispatcher |
| `src/farmbench/runner/scenario-library.ts#runScenario` (missing→full) | yes | yes | scenario library / lifecycle drivers |

No zero-caller helper or unexported anchor was found among the symbols named by the prompt.

## lat.md and docs references

| Reference | Resolved |
|---|---|
| `lat.md/providers.md#Fidelity and perturbation` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/runner-internals.md#Turn transcripts` | yes |
| `lat.md/providers.md#Agent observability` | yes |
| `lat.md/runner-scripts.md#Scripted runs and runners#Scenario library validation` | yes |

## Runtime probes executed (2026-12-29, seed 1)

| Probe | Result | Evidence |
|---|---|---|
| Tool exposure / dispatch | `get_observation` found, admitted, provider-visible; returned `OK` in all four levels | 01 |
| Full identity | `applyObservability(full) === obs`; only additive envelope keys on the tool result | 03 |
| Noisy bands | water 140→134.44; ids/counts unchanged; `get_fields` returned raw 140 | 04 |
| Delayed notices | synthetic day 2: full kept day 2/3 notices, delayed kept only day 1 | 05 |
| Delayed read tools | `get_chain_audit` 31→0, `get_elevator_slots` 7→0, `get_lease_status.upcomingRent` 2→0 | 05 |
| Missing counts | seed 1 day 2: alerts 18→12, deadlines 7→6, note says `0 record(s)` | 06 |
| Missing dangling references | seed 3 drops `F-001` (energyQuotes/trafficability keep it); seed 9 drops `H-001` (welfare/speciesChore/v6/alerts keep it) | 06 |
| Missing static catalogue | `get_info_network.catalogue.sensors` 5→4, `events` 5→2 | 06 |
| Action + settlement parity | `buy_sensor` + 8 phases → identical `stateHash`/`navCents`/`cashCents`/clock in all four levels | 07 |
| Delta mode | `get_observation({mode:'delta'})` returned a delta envelope | 01 |
| Committed year reference | `docs/reference/scripted-year-baseline.json` seed 1: `finalHash 362bcd64…`, terminal NAV 12064668, profit -23045970, harvested 0 | 08 |

## Limitations (recorded as required)

- **Full 365-day live dispatcher years were not executed.** Observed short probes ran ~1.7 s per phase in this container; four levels × 365 days × 4 phases is impractical here. Year-scale evidence therefore relies on the committed `docs/reference/scripted-year-baseline.json` artifact (which contains only the default/full configuration) plus source verification and the short fixed-seed parity probes above.
- The reference artifact does not vary fidelity; no committed 365-day observability-parity artifact exists.
- All probe scripts were run from the workspace against `src/farmbench` with `seed: '1'` unless a seed sweep was stated. No live model provider was invoked.

## Summary

- Runtime-confirmed: transform is live, deterministic and view-only; full fidelity is identity; before/after 8-phase settlement matches across levels.
- Runtime-confirmed defects: delayed read-tool over-filtering (F-01); missing dangling references (F-02); noisy read-tool bypass (F-03); missing omission count under-reporting (F-04); missing catalogue thinning (F-05).
- Source-confirmed defects: unused `reportKey` (F-06); scenario `missing`→`full` downgrade (F-07); `noticeCount` doc mismatch (F-08); full envelope additive fields (F-09); `mode` schema (F-10).

## Implementation verification (2026-12-31)

Commands executed after implementing the fixes (narrow scope, touched files only):

| Command | Result |
|---|---|
| `bun test tests/unit/runner/observability-fidelity-contracts.test.ts` | **13 pass, 0 fail** — includes new regressions for F-01, F-03, F-04, F-05 and F-10 plus the existing F-02/noisy/persistence contracts. |
| `bun test tests/unit/runner/observability-zone-parity.test.ts` | **2 pass, 0 fail** — noisy zone and herd-detail parity preserved. |
| `bun test tests/unit/runner/agent-surface.test.ts` | **15 pass, 1 fail** — failure is pre-existing and unrelated (`src/farmbench/engine/observe.ts:486` `futureOrder.machineId` fixture in `multi-seed observation fuzzing`); no touched file is involved. |
| `bunx biome check src/farmbench/runner/observability.ts src/farmbench/tools/registry/observe.ts src/farmbench/runner/dispatcher.ts tests/unit/runner/observability-fidelity-contracts.test.ts` | **No errors** (2 pre-existing shadow-variable warnings). |
| `bun run lat check` | Exits 1 with 281 pre-existing repository errors; **no `lat.md/providers.md` errors**. |
| Probe `/tmp/probe-all.ts` (seed 1, seed `probe-seed-3`) | F-01 chain-audit 31/31, elevator slots 7/7; F-02 no `F-001`/`H-001` in missing view; F-03 get_fields soil water 137.63 matches observation 137.63; F-05 sensors 5→5, events 5→5; F-10 bogus mode `VALIDATION_ERROR`. |

No golden/reference artifact regeneration was needed; no full-suite run was performed.
