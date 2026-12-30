# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/observability/11-observation-delta-integrity-farmer.md`.

Evidence classes: `source-verified`, `runtime-probed-seed1`, and (for the cap
boundary only) `seed1-state-fixture`. Each finding below cites the probe and/or
the file/symbol live-caller chain.

## Severity-ranked findings

### F-01 — Medium: delta mode is undiscoverable from the published tool contract

**Evidence:** `probes/probe-01-tool-exposure.seed1.ts`; `source-verified` at
`src/farmbench/tools/registry/observe.ts` (get_observation entry, line 328) and
`src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (line 2034).

- The `get_observation` description is only `"Return the current agent-visible
  observation."` (`registry/observe.ts:332`).
- The published input schema does contain `mode` (contrary to the audit
  prompt's suspicion), but the property is `{"not":{"type":"null"}}` — no
  description, no `enum`, so an agent cannot tell `'delta'` is supported
  (`probe-01` `schemaAdmitsMode: true`, declared keys include `mode`).
- `observationModeFromArgs` (`dispatcher-transcript.ts:322`) treats only
  exactly `'delta'` as delta, and anything else as full.

**Fix:** give `get_observation` a hand-written `inputSchema` property
`mode: { type: 'string', enum: ['full', 'delta'], description: 'delta returns only changes since the previous get_observation in this session' }`
and mention it in the tool description. Reject unknown values through
`validateToolArgs` (closed schema) so a typo does not silently full-read.

### F-02 — Medium: delta payload drops budget, failure-lock and identity telemetry

**Evidence:** `probes/probe-04-after-view.seed1.ts` (`delta.data` top-level keys
lack `rounds`, `phaseLocks`, `stateHash`, `navBasis`); `source-verified` at
`src/farmbench/runner/dispatcher.ts:1685` (`withObservationRounds`) and
`src/farmbench/runner/dispatcher-transcript.ts:336-370`
(`observationWithSessionContext`).

- `withObservationRounds` (`src/farmbench/tools/tool-codes.ts:113`) injects
  `rounds` and `phaseLocks` into the `get_observation` handler data before
  `observationWithSessionContext` runs.
- `observationDelta` returns a fixed `ObservationDelta` shape
  (`observe.ts:4915`) that has none of `rounds`, `phaseLocks`, `stateHash`,
  `navBasis`.
- Consequence: an agent that switches to delta mode loses the per-call round
  budget and the 3-strike failure-lock recovery view, plus the state hash and
  NAV basis needed to interpret `financeDelta.navCents` (holding vs forced).

**Fix:** in `observationWithSessionContext`, after
`const delta = observationDelta(previous, projected)`, merge the telemetry
fields from the full `projected` view into the returned delta, e.g.
`{ ...delta, ...(projected.rounds === undefined ? {} : { rounds: projected.rounds }), ...(projected.phaseLocks === undefined ? {} : { phaseLocks: projected.phaseLocks }), stateHash: projected.stateHash, navBasis: projected.navBasis }`.
Alternatively extend `ObservationDelta` with those optional fields and populate
them in `observationDelta`.

### F-03 — Medium: capped notice slice can hide a real notice id and mislabel evictions

**Evidence:** `probes/probe-08-evidence-and-settlement.seed1.ts` part B
(`seed1-state-fixture`); `source-verified` at
`src/farmbench/engine/observe.ts#observationDelta` (lines 6636-6647),
`src/farmbench/engine/observe-views.ts` (`MAX_OBSERVED_NOTICES = 100` at line
138; cap slice at 7785-7805; `noticeCount: allNotices.length` at 8818).

- The count identity does hold: `noticeCountDelta = added - removed +
  noticesDroppedDelta` equals the full count change (verified in
  `probe-05` and `probe-08`).
- But when the cap binds:
  - appending a notice evicts the oldest and reports the evicted id in
    `changes.notices.removedIds` with no way to distinguish "dropped from the
    capped view" from "resolved";
  - prepending a notice yields `noticeCountDelta: 1`,
    `noticesDroppedDelta: 1`, and **no** `changes.notices` — the agent sees a
    count change without the id or content.

**Fix:** in `observationDelta` keep the visible `changes.notices` diff for
bounded payloads, but when `noticesDroppedDelta > 0` emit a separate
`noticesEvicted` count (and, if bounded by `MAX_OBSERVED_NOTICES`, the evicted
ids) so eviction is not presented as resolution; when `noticeCountDelta !== 0`
and `changes.notices` is absent, include at least the added-id count or the
id so no real notice change is suppressed. Also tag evicted ids separately from
`removedIds` in `RecordChanges`.

### F-04 — Low (latent): absent `navCents` is indistinguishable from unchanged NAV

**Evidence:** `source-verified` at `src/farmbench/engine/observe.ts#observationDelta`
(lines 6629-6633) and `Observation.finance.navCents` (optional, line 4051).

- `navCents` is emitted only when both sides are `typeof === 'number'`. If
  either side is absent, the delta is silent — identical to an unchanged NAV.
- In the live path `terminalNavCents` (`src/farmbench/engine/state/nav.ts:82`)
  always returns a number, so this is latent today.

**Fix:** make `Observation.finance.navCents` required (or make
`ObservationOptions.navCents` non-optional when set), or emit an explicit
null/unchanged marker in `financeDelta` when one side is missing.

### F-05 — Low: unknown `mode` silently returns the full view

**Evidence:** `probes/probe-01-tool-exposure.seed1.ts` (`bogusMode: {ok:true,
code:'OK'}`); `source-verified` at
`src/farmbench/runner/dispatcher-transcript.ts#observationModeFromArgs` (line 322).

**Fix:** the enum from F-01 rejects unknown values in `validateToolArgs`;
`observationModeFromArgs` should return a discriminated result or throw for
unrecognized modes rather than defaulting to `'full'`.

### F-06 — Low: no year-scale delta evidence in the committed reference

**Evidence:** `docs/reference/scripted-year-baseline.json` (seeds 1–3, 365 days,
`profitCents` -23045970 / -27508202 / -16597981, 0 harvested lots; no delta
trace); `source-verified` at `src/farmbench/runner/scripted.ts#invokeDirectTool`
(line 1015) calls `observationWithSessionContext` without `mode`.

**Fix:** add a scripted-reference scenario that calls `get_observation` with
`mode:'delta'` after a posting-producing action and pins the delta/reconciliation
in `docs/reference/` so the 365-day driver exercises the delta contract.

## Verified hypotheses from the prompt (not defects)

- `mode` **is** in the published `get_observation` schema (`probe-01`).
- `observationDelta` has a live non-test caller
  (`src/farmbench/runner/dispatcher-transcript.ts:370`), and is exported via
  `src/farmbench/public/engine.ts` / `engine-core.ts` — not a test-only helper.
- `noticeCountDelta` is **not** derived from `state.notices.length` independently
  of the visible slice; it equals full count + dropped delta exactly
  (`probe-05`, `probe-08`).
- `financeDelta` equals the before/after `buildObservation` finance fields
  exactly for changed keys (`probe-06`).
- `ObservationDelta` fields reconcile with the full `Observation` contract for
  the counts and finance keys (see F-02 for the dropped telemetry fields).
- `noticeCountDelta` / `financeDelta` are local consts inside
  `observationDelta`, not unexported published helper functions (correcting the
  prior report's F-01/F-02).
