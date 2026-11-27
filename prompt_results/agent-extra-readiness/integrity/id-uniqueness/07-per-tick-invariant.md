# Stage 7 — Per-tick invariant

## Question

Does a duplicate-id violation surface as a fail-fast invariant error in the agent's tool result or observation at the validated tick, or is it swallowed?

## Intended contract (docs)

`lat.md/invariants.md#Invariant hub` (lines 3–11): "Invariants run on every validated tick and on every persisted read, making corruption fail fast." `lat.md/simulation.md#Farm state and invariants` (line 29): `assertStateInvariants` runs on every tick and snapshot read. `lat.md/cli-and-operations.md#Verification depth` (lines 37–41): `verify-run` re-runs domain invariants before archive checks. `lat.md/error-model.md#Error taxonomy` says harness faults are typed records, not loose throws.

## What works

- The hub is wired at several points: `src/farmbench/engine/tick.ts#runTick:95` (per-tick, `validate ?? true`), `src/farmbench/engine/facade.ts#endPhase:268-270` (night close / `validateAlways`), `src/farmbench/engine/effects.ts#applyEffects:113`, `createRun`/`restoreRun` (`facade.ts:154,210`), `scenario.ts:473`, `scheduler/index.ts:682`, and CLI `verify-run.ts:28`.
- In the full `--seed 1` season with a machine pivot, `assertStateInvariants` was called at each of 1095 dispatcher snapshots: `invariantFailures: 0`, `firstInvariantFailure: null`. The no-pivot CLI reference also completes 1460 steps.
- Duplicate detection within a collection is genuinely fail-fast: probe `pivot.ts` P1 produced `invariantAfterPivot: 'state contains duplicate herd IDs'`, and `end_phase` threw the same message rather than silently continuing.

## What is broken or missing for an AI agent

- **The minting tool returns `OK` with corrupt state; the error arrives later as an uncaught throw.** Probe `pivot.ts` P1: `buy_livestock` (second buy) returns `code:'OK'`; the next `end_phase` call **throws** `state contains duplicate herd IDs` out of `src/farmbench/runner/dispatcher.ts#invokeTool:803` instead of returning a `ToolEnvelope` rejection. The agent receives an exception, not an actionable `ok:false`/`code` result.
- **`validateAlways` does not close the gap.** Probe `validatealways.ts`: with `validateAlways: false` and `true`, the duplicate-minting tool returns `ok:true, code:'OK'` and only `end_phase` throws. `validateAlways` is read only at `facade.ts:268` (`endPhase`), so the tool boundary is unvalidated.
- **Mutation handlers bypass `applyEffects`.** `buyLivestock` (`registry-livestock-sales.ts:908-990`) and `cull_livestock` build state by object spread using `postLedgerEntry`/`recordSale` directly, so the invariant at `effects.ts#applyEffects:113` never fires for them. That is the structural reason the bad state is handed back as `OK`.
- **Not every tick is validated by default.** `facade.ts:268` sets `validate = options.validate ?? (validateAlways || phase === 'night')`, so morning/afternoon/evening ticks skip the hub unless the caller opts in. The docs' "every validated tick" is conditional, not universal.

## Fix

1. Wrap `invokeTool`'s handler/phase commit in a try/catch that converts an `assertStateInvariants` throw into a `ToolEnvelope` failure with a stable code (e.g. `STATE_INVARIANT_VIOLATION`) and the failing invariant text in `data`, so the agent sees a structured rejection at the offending call.
2. Validate state at the handler boundary for every mutating tool (or route all mutations through `applyEffects`) so `validateAlways` and the default path both reject the duplicate mint immediately.
3. In `lat.md/invariants.md#Invariant hub`, state precisely which ticks are validated (night close by default; all ticks with `validateAlways`).

## Evidence citations

`--seed 1` probes `pivot.ts` P1 (`endPhaseAfterPivot 'THREW: state contains duplicate herd IDs'`), `validatealways.ts` (both modes: `secondBuy {ok:true,code:'OK'}`, `endPhase {threw:...}`), `fullseason.ts` (`invariantFailures: 0`, `snapshotCount: 1095`); `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149`; `src/farmbench/engine/tick.ts#runTick:95`; `src/farmbench/engine/facade.ts#endPhase:268-270`; `src/farmbench/engine/effects.ts#applyEffects:104-115`; `src/farmbench/runner/dispatcher.ts#invokeTool:803`; `lat.md/invariants.md#Invariant hub`.
