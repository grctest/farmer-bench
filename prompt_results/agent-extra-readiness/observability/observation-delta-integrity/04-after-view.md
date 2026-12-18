# Stage 4 - After view

**Question:** capture the after observation from the same day/phase so delta
mode is selected, not a full view.

## Contract (what the docs promise)

- `lat.md/runner-internals.md#Observation and result caching`: `mode:'delta'`
  "returns only changes for that session".
- `src/farmbench/engine/observe.ts#observationDelta` doc: "Returns the full
  observation for a new day, otherwise only changed records."
- `lat.md/tools.md#Observations`: the provider loop rebuilds the observation per
  round and trims it to the context window.

## Implementation

`src/farmbench/engine/observe.ts#observationDelta` (4723-4813):

- full view if `previous === null` or `previous.yearIndex !== current.yearIndex`
  or `previous.day !== current.day` (4727-4733);
- otherwise a header (`yearIndex`, `day`, `phase`, `date`, `fromTick`, `toTick`)
  plus optional `workOrderCountDelta`, `noticeCountDelta`, `noticesDropped`,
  `noticesDroppedDelta`, `financeDelta` and `changes` for fields, herds, work
  orders, alerts, notices, deadlines, postings and events.

`src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
(63-98) is the only production caller. It projects the observation, stores it as
`LAST_PROJECTED_OBSERVATION`, and returns `observationDelta(previous, projected)`
when `mode` is `'delta'`. `src/farmbench/runner/dispatcher.ts#invokeToolDispatch`
passes `observationModeFromArgs(args)` (1048-1053). The baseline is per
`ToolSession`, so it survives the whole 365-day attempt in one WeakMap entry.

## What works

- Same-day calls do select delta mode, and a day change does return the full
  observation - the two documented branches are implemented exactly.
- The full view is returned by reference from the current observation, so a new
  day cannot produce a partial merged view.
- The baseline is session-scoped and bounded (one Observation per session), so a
  year-long run does not accumulate baselines.
- `fromTick`/`toTick` let a careful consumer verify the interval the delta covers.

## What is broken or missing

1. **The after view cannot be requested through the tool surface.** `mode` is
   rejected by `validateToolArgs` (see stage 1), so a real agent never gets a
   delta; the delta branch is reachable only by direct calls in code or tests.
2. **`Observation` and `ObservationDelta` are not discriminated.** The union is
   `Observation | ObservationDelta` (`src/farmbench/engine/observe.ts`
   4723-4726) with no `kind`/`mode` tag. A delta has no `tick`, `finance`,
   `fields`, `inventory`, `markets`, etc.; a consumer that treats it as a full
   observation reads missing values as absent/empty rather than "not reported".
   `src/farmbench/runner/dispatcher-transcript.ts` returns it through the same
   `data` slot as a full observation with no marker.
3. **Only eight record families are covered.** `changes` covers fields, herds,
   work orders, alerts, notices, deadlines, postings and events. The full
   `Observation` also carries inventory, machinery, structures, storage, markets,
   contracts, lender, programs, water, weather, opportunities, sales,
   certification, rounds, capacity, `yesterday`, `cashFlow`, `settlementBasis`,
   `advisoryProjection`, the transcript and dozens more. An omitted family is
   indistinguishable from an unchanged one - there is no `notReported` list and
   no `complete: false` flag.
4. **Phase changes are not full views.** Only day/year changes force a full view.
   A phase advance within the same day keeps delta mode, which is intended, but
   the delta header silently changes `phase` while the `changes` sets are diffed
   against the previous phase's observation.
5. **The baseline is at-most-once, not acknowledged.** `LAST_PROJECTED_OBSERVATION`
   is written at projection time (dispatcher-transcript.ts 95-96), before
   `boundToolResultData` can truncate the payload and before the model consumes
   it. If a delta is truncated, dropped by context trimming
   (`src/farmbench/providers/conversation.ts#trimConversation`, 234-238) or
   simply not acted on, the next delta is diffed against the unseen view and the
   missed changes are never replayed.
6. **The baseline is overwritten by failed calls** (stage 1), so an after view
   can be computed against a `ToolFailureData` object.

## Fixes

- Add a discriminant: `interface ObservationDelta { readonly kind: 'delta'; ... }` and have the dispatcher wrap the result as `{ kind: 'delta', delta }` (or require an explicit `mode` echo in the response).
- Declare the covered families on the type and add `notReported: readonly string[]` (or `complete: false`) so an agent knows what a delta cannot tell it.
- Replace the implicit WeakMap baseline with an explicit cursor echoed in each delta (`fromTick`/`toTick` already exist) and accept a caller-supplied `sinceTick`, so a missed delta can be replayed.
- Record the baseline only on `ok` results and only after bounding, or store a digest of the delivered payload.
- Add `mode` to the schema (stage 1) and an end-to-end test through `invokeTool`.

## Evidence

Source-verified: `src/farmbench/engine/observe.ts`,
`src/farmbench/runner/dispatcher-transcript.ts`,
`src/farmbench/runner/dispatcher.ts`, `src/farmbench/providers/conversation.ts`,
`src/farmbench/runner/limits.ts`.
Test-pinned: `tests/unit/engine/p0-observation-pipeline.test.ts` (140-167)
asserts `fromTick` continuity and a cash delta using direct calls.
Runtime-probed: none.
