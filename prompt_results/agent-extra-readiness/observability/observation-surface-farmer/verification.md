# Verification

Re-derived on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`seed = "1"`) dispatcher probes. All report `.md` files in this
folder were overwritten; `prior/` was not present and `probes/` was left
untouched except for adding the new probe files referenced below.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read source and traced the live caller chain in `src/farmbench/**` |
| `runtime-probed` | Executed a fixed-seed (`seed = "1"`) dispatcher probe under `probes/` |
| `committed-artifact` | Read a committed reference artifact under `docs/reference/` |
| `doc-verified` | Read the relevant non-test `lat.md` section |

## Scope of reading

- All non-test `lat.md` docs were listed; the following were read for this lens:
  `lat.md/tools.md#Observations`, `lat.md/tools.md#Tool contracts and perception`,
  `lat.md/runner-internals.md#Observation and result caching`,
  `lat.md/state-model.md#Active domains`, `lat.md/livestock.md`,
  `lat.md/finance.md`.
- Root `README.md`.
- `prompts/extra-prompts/observability/01-observation-surface-farmer.md`.
- `lat.md/plans/`, `lat.md/deferred/`, `lat.md/tests/`, `lat.md/.cache/` were
  not read.

## Source anchors checked

| Anchor | File present | Symbol present | Live caller |
|---|---|---|---|
| `src/farmbench/engine/observe.ts#Observation` | yes | yes | `buildObservation` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `get_observation` tool; `buildDayPrompt` |
| `src/farmbench/engine/observe.ts#cachedObservation` | yes | yes | `src/farmbench/providers/prompt.ts:537` |
| `src/farmbench/engine/observe.ts#observationCacheKey` | yes | yes | `cachedObservation` |
| `src/farmbench/engine/observe.ts#herdCareWithDueDay` | yes | yes | `buildObservation` |
| `src/farmbench/engine/observe.ts#HerdCareObservation` | yes | yes | `observe-views.ts` herdCare builder |
| `src/farmbench/engine/active-domains.ts#activeDomains` | yes | yes | `buildObservation`, `hasDomain` |
| `src/farmbench/engine/active-domains.ts#domainCapabilityMap` | yes | yes | `buildObservation` |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | tool registry |
| `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` | yes | yes | `husbandry_task` |
| `src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes` | yes | yes | `boundToolResultData` |
| `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` | yes | yes | `providers/conversation.ts`, `dispatcher.ts` |
| `src/farmbench/engine/observe-views.ts#herdDetailView` | yes | yes | `buildObservation` at `observe.ts:6266` |
| `src/farmbench/engine/observe-views.ts#bindObservationCatalog` | yes | yes | `buildObservation` |
| `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | yes | yes | `observe.ts`, `providers/prompt.ts:374` |
| `src/farmbench/engine/profit-opportunities.ts#assertOpportunityRelevanceCoverage` | yes | yes | module init at `profit-opportunities.ts:1042` |

No zero-caller doc-named helper was found for this lens.

## Probes executed

All probes live under `probes/`, with source `.ts`, captured stdout `.out`,
and empty `.err` (exit 0 unless noted).

| Probe | What it checks | Result |
|---|---|---|
| `probe-01-start-surface.seed1.ts` | `get_observation` callable; top-level field inventory; domains; readiness; state truth | Pass; 57 declared fields + 5 wrapper keys (62 keys); herdCare present; no workers |
| `probe-02-inputs-readiness-cash.seed1.ts` | `order_input`, feed/water readiness, `hire_worker`, `cashFlow` | Works; exposes F-03 (`logistics.pendingInputs` 0 while top-level 1) |
| `probe-03-herdcare-dueday-collapse.seed1.ts` | multiple care reasons due on different days | Fails expectations; confirms F-01 |
| `probe-04-observation-cache.seed1.ts` | cache freshness by state identity/options; in-place mutation; dispatcher identity swap | New state fresh; in-place stale (F-08); dispatcher replaces state |
| `probe-05-phase-loop.seed1.ts` | `end_phase` through interactive phases; observation hash; pending delivery clear | Pass; hash changes per phase; pending clears day 2 morning |
| `probe-06-enabling-tool-resolve.seed1.ts` | every tool hint resolved against `findTool`; per-slice hint coverage | 136 hints; 7 unresolved with embedded args (F-06); 7/15 slices no hint |
| `probe-07-cache-key-transcript-gap.seed1.ts` | cache key vs full transcript entry | Collision confirmed (F-07) |
| `probe-08-settlement-effects.seed1.ts` | state/cash/ledger/scheduled/workforce before-after actions | Pass; mechanics settle |
| `probe-09-reason-to-task-mapping.seed1.ts` | published `due` reason used as `husbandry_task.task` | 3/6 rejected; confirms F-02 |
| `probe-10-aquaculture-domain-slice.seed1.ts` | pond state activates `aquaculture` and publishes `ponds` | Pass; pond row lacks enablingTool |

## Method details

- Fixed seed: `seed = "1"` for every `createRun`.
- Tools were invoked through `createSession` + `invokeTool` from
  `src/farmbench/runner/dispatcher.ts`, except where a constructed state was
  passed to `createSession` to isolate a single seam (probes 03 and 10).
- Probes 03 and 10 construct state from a seed-1 `createRun` by changing only
  the clock/care ledger or adding a pond; they do not alter the source tree.
- No live model provider was invoked.

## Limitation — 365-day run not executed

A full 365-day live dispatcher run was not executed in this environment
(each simulated day is expensive; a 365-day loop would take far longer than the
session budget). Year-scale evidence is therefore:

1. the source-level tracing above;
2. the short fixed-seed dispatcher probes (two simulated days for the phase
   loop);
3. the committed seed-1 reference artifact
   `docs/reference/scripted-year-baseline.json`, which records the 365-day
   scripted run (`outcome: completed`, `terminalNavCents: 12064668`,
   `profitCents: -23045970`, `harvestedCropLots: 0`,
   `finalHash: 362bcd64…`).

Because of this limitation, the claim "every actionable slice appears on every
phase of a full 365-day year" is **not** directly proved by execution. It is
supported by source tracing plus two-day probes for the seed-1 opening state
and by the committed baseline for the full-year outcome.

## Known pre-existing noise

`bun run scripts/check-unused-exports.ts` emits a long list of pre-existing
unused exports unrelated to this lens (water-operations, weather, prompt,
replay, season, etc.). None are among the helpers named by
`lat.md/tools.md#Observations` or this prompt; they were not treated as
findings here.


## Implementation verification (2026-12-31)

Re-run after implementing F-01..F-10:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/observation-surface-farmer.test.ts` | 13 pass, 0 fail (covers F-01..F-10) |
| `bun test tests/unit/engine/observe-cache.test.ts tests/unit/enabling-tool-integrity.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-12.test.ts tests/unit/w4-poultry.test.ts` | 20 pass, 0 fail |
| `bun test tests/observation-alerts.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/backlog-r8-agent1.test.ts -t "round-8 tile installation preview"` | 1 pass, 0 fail |
| `bunx biome check <touched files>` | 0 errors, pre-existing warnings/info only |
| `bun prompt_results/.../probes/probe-02-inputs-readiness-cash.seed1.ts` | `v6.logistics.pendingInputs: 1`, `pendingInputs[0].enablingTool: cancel_input_order`, `v6.logistics.enablingTool: get_input_market` |
| `bun prompt_results/.../probes/probe-07-cache-key-transcript-gap.seed1.ts` | `sameRef: false` |
| `bun prompt_results/.../probes/probe-10-aquaculture-domain-slice.seed1.ts` | `ponds[0].enablingTool: manage_fish_pond` |
| `bun prompt_results/.../probes/probe-06-enabling-tool-resolve.seed1.ts` | None of the seven originally reported argument-embedded paths remain unresolved; remaining composite hints parse via `parseToolReference` |

### Environment observations

- `probe-03` and the other probes that inject a crafted care ledger through the
  dispatcher now fail the state invariant because the crafted `care` object has
  no `recentTasks` array; the per-reason due-day behavior is covered directly by
  `tests/unit/engine/observation-surface-farmer.test.ts`.
- `husbandry_task feed` through the dispatcher in this tree returns
  `INVARIANT_VIOLATION` for an unrelated fractional inventory quantity
  (`inventory.L-002.quantity=1993.4`). The F-02 alias regression calls the tool
  handler directly and passes; the inventory issue is outside this lens.
