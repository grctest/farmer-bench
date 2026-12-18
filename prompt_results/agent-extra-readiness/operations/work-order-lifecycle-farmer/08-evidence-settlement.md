# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that the lifecycle holds, or is it cosmetic?

**Probe status:** per the operator constraint, no fixed-seed dispatcher probe, no `bun test`, and no CI check were run. Runtime behaviour was **not re-probed**; this stage is static/committed-artifact evidence only.

## What works (source-verified / committed-artifact)

- **Observable state:** orders persist in `state.workOrders`; `get_work_orders` (`registry/observe.ts:450`) exposes the full history, and `buildObservation` projects status/progress/gates per round (`observe.ts:1949/4013`, `observe-views.ts:4820`). Terminal immutability is therefore inspectable through the public tool surface, not merely internal.
- **Invariant evidence:** `assertWorkOrders` (`invariants.ts:903–924`) validates status, operation, progress 0..100, field/machine/operator references and effect-kind pairing; it runs at night close and on snapshot reads (`lat.md/simulation.md`, `lat.md/invariants.md`). A corrupted transition value fails closed at a phase boundary rather than drifting silently.
- **Settlement evidence:** `recordCompletedWorkOrder` is deduped by `workOrderId` (`operations-log.ts:159–164`) and called once per completed scheduler order (`scheduler/index.ts:2538–2542`); `missingRecordFindings`/`priceMissingRecord` (`tools/registry/scheduler-verification.ts`) price unpapered work, documented in `lat.md/scheduler.md#Missing-record findings`.
- **Season evidence:** `docs/reference/scripted-year-baseline.json` records deterministic 365-day runs for three fixed seeds with opening/terminal NAVs, profit and final hashes; `scripts/check-reference-year.ts` recomputes them (per `lat.md/validity-evidence.md:11`). This confirms the year is replayable, though not lifecycle-specific.

## What is broken / missing

- **No lifecycle-specific fixed-seed evidence.** The reference-year artifact records outcomes and hashes but no work-order transition sequence, no terminal-state snapshot and no illegal-transition/rebinding probe. `lat.md/validity-evidence.md` and `lat.md/scoring.md` document nightly harness and lens counterfactuals but no work-order lifecycle lens. A bug that made `completeWorkOrder` cosmetic (e.g. a status flip with no settlement) would not be caught by the committed year artifact.
- **No invariant on transition legality or terminal immutability.** `assertWorkOrders` checks vocabulary and references only; it does not verify that a persisted order reached its status via an `ALLOWED` edge or that a terminal order released bindings. Combined with the direct terminal writers (F6), immutability is a convention, not an enforced invariant.
- **No legal-transition readout in observation (F8)** means the agent cannot self-audit the lifecycle from its own view; it must call `get_work_orders` and know the hidden table.

## How to fix

- Add a fixed-seed `--seed 1` scripted probe (separate from this audit) that: creates an order, activates it, advances to 100%, calls `completeWorkOrder`, asserts `status === 'complete'` and a single operations-log row, then attempts `cancel`, `pause`, `resume`, `activate` and `delegate` on it and asserts each returns a domain rejection with a known code and `harness: false`; commit its transcript digest as lifecycle evidence.
- Extend `assertWorkOrders` with a replayable check: for terminal statuses require released bindings (or an explicit `recordedOnly` exemption), and require a `settlementId`/`settledTick` when an operations-log entry exists.
- Publish `legalTransitions` in `WorkOrderObservation` (F8) so the agent's own reasoning can be checked against the engine's table.

**Evidence:** source-verified (observe.ts:1949/4013, observe-views.ts:4820, registry/observe.ts:450, invariants.ts:903, operations-log.ts:153, scheduler/index.ts:2538, scheduler-verification.ts); committed-artifact (`docs/reference/scripted-year-baseline.json`, `lat.md/validity-evidence.md:11`). No runtime probe.
