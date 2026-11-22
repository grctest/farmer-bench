# Stage 1 — Orientation: can the agent see neighbours, standing and complaint history?

[[lat.md/community-welfare#Community and welfare#Community standing]] says neighbour standing responds to complaints and shapes local access and reputation; [[lat.md/tool-catalog#Tool catalog#Info, compliance, and systems]] lists `get_community` as the community read. This stage checks whether an agent can actually perceive the nuisance landscape before acting.

## What works

- **`get_community` is exposed and reads real state.** The tool is registered at `src/farmbench/tools/registry/community.ts:106-121` (`communityToolEntries` at `:65`) and returns `communityReport(state)` from `src/farmbench/engine/community.ts:141-167`: `averageStanding`, `band` and, per neighbour, `id`, `name`, `kind`, `standing`, `band` and `complaints`. Phase is `*`, so it is callable every phase.
- **`get_reputation` adds the counterparty view.** `src/farmbench/tools/registry/community.ts:68-105` returns `reputationReport(state)` plus the same `communityReport`; `buildObservation` also assembles a `reputation` summary with `score`/`band` (`src/farmbench/engine/observe.ts:1138-1147`).
- **Sensitive neighbours really exist in seed state.** `src/farmbench/catalog/data/community/neighbours.json:1-88` defines a sensitive orchard (1.2 km), a beekeeper (0.6 km, `sensitive_crop: true`), a water body (0.4 km) and a town (2.5 km), all at standing 50. `NeighbourState` (`src/farmbench/engine/state/community-state.ts:20-34`) carries `sensitiveCrop`, `waterBody`, `distanceKm` and `bearing`.
- **Arguments are callable.** `file_complaint` and `trade_with_neighbour` appear in the generated fallback table `src/farmbench/tools/input-schema-fallbacks.json` with `neighbourId`, `kind`, `product` and `quantity` keys; `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:240-247`) merges `COMMON_TOOL_ARG_KEYS` (`:115-237`) so native callers can supply them ([[lat.md/tool-domains#Tool domains#Schema fallbacks]]).

## What is broken or missing

- **No community view in the base observation.** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`, interface at `:444-613`, alert assembly at `:885-973`) has no `community`/`neighbours` field. A provider-driven agent only sees standing if it spends a round on `get_community`. [[lat.md/tools#Agent tools#Observations]]
- **Proximity and sensitivity are hidden.** `communityReport` (`:141-167`) deliberately omits `distanceKm`, `bearing`, `sensitiveCrop`, `waterBody` and `cropId`. The agent can see *that* there is an apiary, not that it is 0.6 km downwind, so it cannot triage which neighbour matters.
- **No complaint chronology.** Only a cumulative `complaints` counter is returned; there is no list of complaint kinds, days or notice ids. `COMMUNITY_COMPLAINT` notices exist in state (`src/farmbench/engine/community.ts:309-332`) and reach `Observation.notices` generically via `src/farmbench/engine/observe.ts:1006-1013`, but there is no enabling tool that answers or remediates one.
- **Complaint events are anonymous alerts.** `buildObservation` maps active events to `AlertObservation` using only `event.name` and `event.severity` (`src/farmbench/engine/observe.ts:881-892`), e.g. "Neighbour odour complaint", with no neighbour, kind code or `requires` hint.
- **Field-level observations carry no nuisance context.** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) exposes soil water/temp, trafficability, GDD and stage but no odour, runoff, noise or trespass signal.

## Fix

1. Add a `community` view to `Observation` in `src/farmbench/engine/observe.ts#buildObservation`, populated from `communityReport` **plus** `distanceKm`, `bearing`, `sensitiveCrop`, `waterBody` and a bounded recent-complaint list.
2. Extend `communityReport` (`src/farmbench/engine/community.ts:141-167`) to include those fields, or add a `communityDetailReport` used only by observation so the public tool output stays compact.
3. Give `COMMUNITY_COMPLAINT`/`SPRAY_DRIFT_COMPLAINT` notices an `enablingTool` in `noticeEnablingTool` (`src/farmbench/engine/observe.ts`) pointing at a new remediation tool (see [stage 6](stage-6-price-and-terms.md)).
4. Add a `community` alert when average standing crosses a `communityStandingBand` boundary so standing loss is visible without an explicit read.

**Verdict for this stage:** partially works — standing and counts are readable on demand, but the sensitive-neighbour and proximity data that drives complaints is server-side only, and the base observation gives the agent no prompt-level cue.
