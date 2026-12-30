# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair with its live-caller
chain or a fixed-seed (`seed = "1"`) dispatcher probe captured in `probes/`.

## F-01 (High) — herd-care readiness collapses every due reason to one due day

**Where:** `src/farmbench/engine/observe.ts#herdCareWithDueDay` (line 5264),
`src/farmbench/engine/observe.ts#HerdCareObservation` (line 2820),
`src/farmbench/engine/care.ts#careStatus` (line 399).
**Live-caller chain:** `buildObservation` → `readiness.herdCare` →
`herdCareWithDueDay`; `careStatus` is called by `observe-views.ts` herdCare and
`get_herd_status` (`src/farmbench/tools/registry/foundation.ts:522`).
**Evidence:** `probes/probe-03-herdcare-dueday-collapse.seed1.out` — a seed-1
herd at day 20 with five reasons (`feed` due 18, `water` 19, `bedding` 17,
`inspection` 15, `pen_cleaning_due` unknown) publishes one `dueDay: 15`,
`lastDone: { reason: 'inspection' }`, `overdueDays: 5`.
**Impact:** the agent sees "5 days overdue" but cannot tell which chores are
due when; unknown reasons default to today and can be masked by an earlier
reason; `HerdCareObservation` only projects `beddingAgeDays`.
**Fix:**
- Add a per-reason array to `HerdCareObservation`:
  `reasons: readonly { reason; task; dueYearIndex; dueDay; daysUntilDue;
  overdueDays; lastDone; enablingTool }[]`.
- Compute it in `herdCareWithDueDay` from each `care` stamp; keep the scalar
  `dueDay` as `Math.min(...reasons.map(r => r.dueDay))`.
- Treat a reason with no `CARE_DUE_INTERVAL_DAYS` entry as an explicit
  per-reason `dueToday` instead of `Math.min(due, now)`.
- Add a regression test that builds a herd with two care stamps and asserts
  two distinct entries.

## F-02 (High) — published care reasons are not `husbandry_task` task values

**Where:** `src/farmbench/engine/care.ts#CARE_TASKS` vs `#careStatus`;
`src/farmbench/engine/observe-views.ts` (`enablingTool: careTool.tool` at
line 7326); `src/farmbench/tools/registry/animal-care.ts` (`husbandry_task`).
**Evidence:** `probes/probe-09-reason-to-task-mapping.seed1.out` — passing
`feed_reserve_empty`, `inspection`, or `pen_cleaning_due` as `task` returns
`VALIDATION_ERROR`; `feed`, `inspect`, `pen_cleaning` return `OK`.
**Impact:** a text-only agent that feeds the published `due` string to
`husbandry_task` is rejected for half the reason set; the hint only says
`husbandry_task` with no action.
**Fix:**
- Add a single `CARE_REASON_TASK` map next to `CARE_TASKS`:
  `feed_reserve_empty→feed`, `water_reserve_empty→water`,
  `pen_cleaning_due→pen_cleaning`, `inspection→inspect`, `vet→vet`,
  `bedding→bedding`, `feed→feed`, `water→water`.
- Publish the mapped `task` (and `action`) on each readiness reason row (F-01).
- Optionally accept reason aliases in `husbandry_task` for backwards compatibility.

## F-03 (High) — `v6.logistics.pendingInputs` counts a phantom kind

**Where:** `src/farmbench/engine/observe.ts` (the `logistics` object, lines
460–470) versus `src/farmbench/engine/input-market.ts:910`
(`kind: 'input_delivery'`).
**Evidence:** `probes/probe-02-inputs-readiness-cash.seed1.out` — after
`order_input` the top-level `pendingInputs` has one row and `state.scheduled`
has one `input_delivery`, but `v6.logistics.pendingInputs` is `0`.
**Impact:** the logistics summary tells an agent there are no pending input
deliveries when there are; the same object points at `schedule_delivery` (grain
haulage booking) rather than the input-order tools.
**Fix:** in `src/farmbench/engine/observe.ts`, change the filter to
`item.kind === 'input_delivery' || item.kind === 'fuel_delivery'` and set
`enablingTool: 'get_input_market'` (or expose separate input-order vs fuel
sub-counters). Add a parity assertion `v6.logistics.pendingInputs ===
pendingInputs.length` for input deliveries.

## F-04 (Medium) — several actionable slices publish no enabling tool

**Where:** `Observation.cashFlow` (`src/farmbench/engine/observe.ts:4026`),
`Observation.pendingInputs` (`:4036`), `WorkOrderObservation`
(`src/farmbench/engine/observe.ts:2836`), `Observation.capacity`,
`PondObservation` (`:2556`), `ApiaryObservation`, and `readiness.crew`
(`src/farmbench/engine/observe-views.ts` crew builder).
**Evidence:** `probes/probe-06-enabling-tool-resolve.seed1.out`
(`sliceToolHint` false for `pendingInputs`, `cashFlow`, `domains`, `workOrders`,
`capacity`, `finance`, `notices`; 7 of 15 sampled top-level slices lack a hint
in their subtree).
**Impact:** the agent must discover the right tool from prose docs rather than
the slice it is looking at; `workOrders` relies on a separate alert that only
exists for proposed/paused orders.
**Fix:**
- Add `enablingTool` to `cashFlow` (`project_cash_flow`) and
  `obligationsTool: 'get_upcoming_obligations'`.
- Add per-row `enablingTool` to `pendingInputs`
  (`cancel_input_order` / `get_input_market`).
- Add `enablingTool` to `WorkOrderObservation` derived from status
  (`activate_work_order` for proposed/paused, `get_work_order_resume` otherwise).
- Add `enablingTool` to `PondObservation` (`harvest_fish_pond` when
  `harvestReady`, `manage_fish_pond` otherwise) and `ApiaryObservation`
  (`manage_bees` / `get_apiary_quality`).
- Add a blocked-hand `enablingTool: 'manage_workforce'` on `readiness.crew`.

## F-05 (Medium) — `get_observation` drops the run's catalog bundle

**Where:** `src/farmbench/tools/registry/observe.ts` (`observeToolEntries`,
`buildObservation(state, {...})` call) and
`src/farmbench/engine/observe.ts#buildObservation` →
`bindObservationCatalog(options.catalog)`.
**Live-caller chain:** dispatcher puts `catalog: session.run.catalog` on
context (`src/farmbench/runner/dispatcher.ts:1578`), but the observe tool
spreads only `includeYesterday`, `seed`, `systemNames`.
**Impact:** a run with a custom catalog bundle gets shipped fallback rows from
the observation tool; the prompt path and the tool path can disagree.
**Fix:** pass `catalog: context?.catalog` (and scoped options) into
`buildObservation`; do not call `bindObservationCatalog(undefined)` to clear a
previously bound bundle when no bundle was supplied.

## F-06 (Medium) — argument-embedded hints do not resolve to tool ids

**Where:** `src/farmbench/engine/observe-views.ts:5645`
(`install_tile field_id=...`), `src/farmbench/engine/observe-alerts.ts:5226`
(`perform_species_chore action=collect_eggs`),
`src/farmbench/engine/poultry.ts:220,1085,1128`
(`manage_poultry action=register`).
**Evidence:** `probes/probe-06-enabling-tool-resolve.seed1.out` — 7 of 136
hints fail `findTool(hint)`; `parseToolReference` only splits `action[:=]`, not
`field_id=`.
**Impact:** an agent that passes the published hint verbatim gets
`UNKNOWN_TOOL`.
**Fix:** emit structured `{ enablingTool, action?, enablingArgs? }` and
normalise every hint through `parseToolReference`; change the tile hint to
`enablingTool: 'install_tile'` with `enablingArgs: { fieldId }`.

## F-07 (Low) — observation cache key omits exposed transcript fields

**Where:** `src/farmbench/engine/observe.ts#observationCacheKey` (line 1025)
vs `TranscriptObservation` (line 3064) exposed via
`src/farmbench/engine/observe-views.ts:7836`.
**Evidence:** `probes/probe-07-cache-key-transcript-gap.seed1.out` — two
transcripts with the same tick/round/toolCalls/errorCode but different
`phase`/`promptFingerprint`/`deltas` return `sameRef: true`.
**Fix:** include `phase`, `promptFingerprint` and a hash of `deltas` in the
cache key, or hash the whole transcript entry.

## F-08 (Low) — identity-keyed cache is stale under in-place state mutation

**Where:** `src/farmbench/engine/observe.ts#cachedObservation` (WeakMap keyed
by state identity).
**Evidence:** `probes/probe-04-observation-cache.seed1.out` — mutating
`clock.day` on the same object returns the old day (`sameRef: true`).
**Impact:** latent; the live dispatcher replaces the state object
(`stateObjectReplaced: true`), so the current loop is safe. Any future caller
that mutates in place would see stale views.
**Fix:** add a content revision/hash to the key or make state immutable and
freeze it at the boundary.

## F-09 (Low) — capability map omits `farm` and `bees`

**Where:** `src/farmbench/engine/active-domains.ts#domainCapabilityMap` vs
`#activeDomains`.
**Evidence:** `probes/probe-01-start-surface.seed1.out` — `domains` includes
`farm`; `domainCapabilityMap` has rows only for
livestock/apiary/machinery/storage/manure/aquaculture/extendedSystems.
**Impact:** an agent matching `domains` against `capabilities` sees unexplained
domains.
**Fix:** derive the capability rows from `activeDomains(state)` and add
`farm` (base enterprise) and `bees` (served by apiary) rows.

## F-10 (Low) — `get_observation` and the prompt observation have different shapes

**Where:** `src/farmbench/providers/prompt.ts#buildDayPrompt` passes
`transcript`, `navCents`, `rounds`; the dispatcher patches `rounds` back for
`get_observation` via `src/farmbench/tools/tool-codes.ts#withObservationRounds`
(`src/farmbench/runner/dispatcher.ts:1685`).
**Impact:** the tool payload omits `activity.transcript` and precomputed NAV
while the prompt includes them.
**Fix:** share one `ObservationOptions` builder between the tool and prompt
paths, or document that the tool is the canonical read and the prompt is a
projection of it.

## Non-findings (verified working)

- `get_observation` is registered, `phase: '*'`, no availability gate, and
  callable on seed 1 (probe 01).
- Observation refreshes every interactive phase; a new state object always gets
  a fresh `cachedObservation` (probes 04, 05).
- Feed/water/order/hire settle real state, cash, ledger, reserves and workforce
  (probe 08).
- All doc-named observation helpers have live callers:
  `buildObservation`, `cachedObservation`, `observationCacheKey`,
  `herdDetailView` (`src/farmbench/engine/observe.ts:6266`),
  `bindObservationCatalog` (`buildObservation`),
  `estimateJsonBytes` / `boundToolResultData`
  (`src/farmbench/runner/dispatcher-transcript.ts:391,548`),
  `visibleProfitOpportunities` (`src/farmbench/providers/prompt.ts:374`),
  `assertOpportunityRelevanceCoverage` (module init in
  `src/farmbench/engine/profit-opportunities.ts:1042`).
- No documented open question remains about tool exposure or phase refresh.

## Suggested order of work

1. F-01 + F-02 together (same readiness row).
2. F-03 (one-line count fix + enabling tool).
3. F-04 (tool hints on slices), F-05 (catalog passthrough).
4. F-06 (normalise embedded hints).
5. F-07/F-08 (cache key hardening), F-09/F-10 (metadata parity).
