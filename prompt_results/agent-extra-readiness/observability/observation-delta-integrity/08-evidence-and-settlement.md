# Stage 8 - Evidence and settlement

**Question:** does the probe show only real movements reaching the agent's view,
or is the delta cosmetic/unwired? Does anything here settle?

## Contract (what the docs promise)

- `lat.md/finance.md#Night settlement`: settlement is the ordered Night pipeline;
  observations are read-only projections of settled state.
- `lat.md/design-decisions.md#Evidence over claims`: publication requires
  collected artifacts, not prose.
- `lat.md/finance.md#Idempotent settlement and observation parity`: probe
  evidence stays opt-in through `src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized`,
  and "no probe has been run."
- `lat.md/validity-evidence.md#Engine exploit evidence`: executed probes are the
  evidence standard for behaviour that claims to work.

## Implementation

- The delta is a pure projection: `src/farmbench/engine/observe.ts#observationDelta`
  reads two observations and returns a new object; it never touches `FarmState`,
  the ledger or the RNG. `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
  writes only the session-local `LAST_PROJECTED_OBSERVATION` WeakMap.
- Settlement authority remains in the Night composer
  (`src/farmbench/engine/finance-system.ts#createFinanceSystem`) and in the
  scheduler/tool handlers; `get_observation` is a read-only tool
  (`src/farmbench/tools/registry-types.ts#isReadOnlyTool`).
- The only committed evidence for the long year is the scripted reference
  (`docs/reference/scripted-year-baseline.json`, cited by
  `lat.md/validity-evidence.md#Baselines`) and the golden canary
  (`tests/golden/canary-hashes.ts`). Neither exercises `observationDelta`.
- Probe recording requires `assertProbeAuthorized`; no probe artifact for the
  delta exists in the repo.

## What works

- The delta cannot corrupt the farm: it posts nothing, consumes no RNG and
  returns no state. Whatever it reports, the underlying run is unchanged.
- The finance deltas that are emitted come from the same settled `state.finance`
  fields the score reads, not from a second counter.
- The full-view path that feeds the delta is the same `buildObservation` used
  by the prompt, so the two cannot disagree about the baseline fields.

## What is broken or missing

1. **The delta is effectively unwired from the public tool surface.** The
   documented entry point (`get_observation({mode:'delta'})`) is rejected at the
   boundary (stage 1), so the feature is not observable by an agent at all. This
   is the central finding: the projection exists and has a production caller,
   but the caller is behind an unadvertised, invalid argument.
2. **No end-to-end probe or test drives the delta through the dispatcher.** The
   only tests call `observationDelta` or `observationWithSessionContext`
   directly (`tests/unit/engine/p0-observation-pipeline.test.ts` 133-167,
   `tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` 53-115,
   `tests/unit/engine/wave4-observation-fixes.test.ts` 179-225,
   `tests/unit/tools/leakage.test.ts` 195-241). They cannot catch the schema
   rejection because they never call `invokeTool`.
3. **No evidence artifact records delta behaviour for a season.** The fixed-seed
   probe the prompt asks for would need `mode` to be accepted; the authorized
   probe mechanism is gated and unused. There is therefore no committed proof
   that a full 365-day season produces reconciling deltas.
4. **The delta cannot demonstrate "only real movements".** Because notice
   evictions are reported as removals and can reappear as additions (stage 5),
   and because clock-derived work-order fields churn (stage 7), the delta output
   is a mix of real state changes and view/clock artifacts. Without a probe that
   reconciles against a full observation, the claim is unproven.
5. **Settlement is not the defect, but decision input is.** An agent acting on a
   phantom `removedIds` entry or missing the NAV delta could make a real
   decision (sell, repair, borrow) on wrong state. The delta is read-only, but it
   is not merely cosmetic.

## Fixes

- Make `mode` a declared argument and add one end-to-end scripted test: create a
  session, mutate through a public tool, call `get_observation` in delta mode,
  and assert `noticeCountDelta`, `workOrderCountDelta` and `financeDelta`
  reconcile against `changes` and the two full observations.
- Record a probe digest through the existing authorized-probe seam for one fixed
  seed (`--seed 1`) covering a saturated-notice day, a work-order completion and
  a Night settlement, then commit it as evidence.
- Until then, label the delta in the tool description as experimental and
  incomplete, so an agent does not treat it as a complete observation.

## Evidence

Source-verified: `src/farmbench/engine/observe.ts`,
`src/farmbench/runner/dispatcher-transcript.ts`,
`src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/authorized-probe.ts`,
`tests/unit/engine/p0-observation-pipeline.test.ts`,
`tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts`,
`tests/unit/engine/wave4-observation-fixes.test.ts`,
`tests/unit/tools/leakage.test.ts`.
Doc-pinned: `lat.md/finance.md#Idempotent settlement and observation parity`
("no probe has been run"), `lat.md/evidence over claims`.
Runtime-probed: none.
