# Stage 6 - Delegated validators

Are domain validators actually invoked on every tick, tool commit and persisted read - and are they strong enough to matter?

## What works

- The hub composes the domain modules in a fixed order (`invariants.ts:121-211`), including foundation seams, livestock/apiary, community, waste, manure, sensing/marketing/water, advanced systems, insurance (`invariants-insurance.ts#assertInsuranceState`, `:131`) and the standing reload round-trip (`:189`). Because every hub caller runs the whole composition, a domain is never checked on only one boundary type - the same function runs on tick, dispatch and read.
- Optional seams return early when absent (`lat.md/invariants.md`), so standard states stay valid while realism seams are checked when present.
- Several validators are genuinely structural: clock reconstruction, unique ids, storage capacity, elevator tickets, insurance claim gating, apiary settlement arithmetic, waste spill clocks, manure mass conservation, water-right limits (`lat.md/invariants.md`).

## What is broken (delegated checks weaker than their writers)

- `F-01` (High) - org hierarchy. `assertOrgHierarchy` (`src/farmbench/engine/delegation.ts:146-181`) validates `orgChart`, whose `managerFor` (`:79-86`) **heals** an absent, self-referential or non-supervising stored `managerId` to `W-owner` before the chart is built. A persisted `workerSeams[].managerId` naming an unknown worker, a non-foreman, or the worker itself is therefore never rejected, contradicting `lat.md/scheduler.md#Work scheduling#Supervisor hierarchy`.
- `F-02` (Medium) - ledger. `assertLedgerBalanced` (`src/farmbench/engine/ledger.ts:429-459`) checks only global and per-posting debit/credit sums. It does not re-apply the writer's `validateEntries` rules (`ledger.ts:604-623`), does not reconcile `ledger.accounts[]` rows against the posting journal, and does not reject duplicate `onceKey`s.
- `F-03` (Medium) - finance. `assertLedger` (`invariants.ts:1137-1175`) reconciles cash and term loans, but never compares `finance.operatingLineCents` with the `operating_loan` account nor `finance.debtCents` with anything; `assertFinance` (`:1178-1233`) leaves tax-prepayment fields and obligation `kind`/`dueDay` unvalidated.
- `F-04` (Medium) - work orders. `assertWorkOrders` (`invariants.ts:835-964`) validates status/operation enums, bindings for active/reserved, effect-data coupling and fertilizer reservation, but never resolves `fieldId`/`machineId`/`operatorId` against state, never bounds `createdTick`/`lastProgressTick`/`dueDay`, and never checks terminal orders for stale bindings.
- `F-05` (Medium) - non-finite numerics. Many comparisons are of the form `value < 0 || value > max`, which are both false for `NaN`. Example verified at `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` (`:210-250`: `event.head < 0`, `control.conditionPct < 0 || > 100`, bedding/pest counters). `core/canonical.ts` rejects non-finite numbers only at hash time, so the failure surfaces later as an unattributed error.
- `F-11` (Low) - coverage. `assertCoverageInvariants` (`src/farmbench/engine/scheduler/work-orders.ts:1406-1479`) checks run ordering/overlap and `progressPct`, but does not derive `doneAcres` from the mask, restrict `cellM` to 1/5/10, validate `dirtyChunks`, or cross-check `zoneProgress`/`committedZones` keys against `zones`.

## Fixes

See the per-finding sections in [findings-and-fixes.md](findings-and-fixes.md) for exact edits and regression cases.

## Verdict

Partially functional: invocation is complete, but several delegates accept states their own writers cannot produce.
