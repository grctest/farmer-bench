# Findings and fixes (ranked)

Counts: **Critical 0, High 1, Medium 4, Low 4.** All findings are source-verified (file:line); runtime was **not re-probed** (no dispatcher probe, test suite or model provider authorized). "Accepted today" means the validator's own source conditions cannot reject the value, proven by inspection, not by execution.

## F-01 (High) Org-hierarchy invariant validates a healed view, never the persisted manager link

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/delegation.ts#managerFor` (79-86), `#orgChart` (109-128), `#assertOrgHierarchy` (146-181); reached from `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState` (663-734) and the hub (`invariants.ts:143`).
- Why: `managerFor` replaces an absent, self-referential or non-supervising stored `managerId` with `W-owner` *before* `orgChart` builds the nodes that `assertOrgHierarchy` checks. Consequently a persisted `workerSeams[].managerId` naming an unknown worker, a non-foreman, or the worker itself is never rejected; over-span is measured against the healed parent; a cycle involving a non-supervisor collapses to the owner. This contradicts [[scheduler#Work scheduling#Supervisor hierarchy]] ("rejects cycles, unknown managers, non-foreman supervisors, and over-span") and defeats the fail-fast purpose of the gate. `grep managerId src/farmbench/engine/state/*.ts` finds only type declarations (`foundation-seams.ts:392,486`), so no other invariant covers it.
- Exact fix: add a raw-seam pass in `assertOrgHierarchy` before healing: for every `workerSeams` entry with a `managerId`, require the manager to exist among employed workers (or `W-owner`), be a foreman (owner exempt), not equal the worker, and keep the raw direct-report count within span; keep the healed chart for display and dispatch. Optionally have `managerFor` return `undefined` for an invalid stored value and let the invariant throw, rather than healing.
- Regression: positive - state with `workerSeams: [{workerId: 'W-2', managerId: 'W-999'}]` throws `TypeError`; a self-managed foreman, a hand managed by a non-foreman, and a foreman with six raw reports each throw. Negative - the canonical owner-led flat crew and a valid foreman with five reports pass.

## F-02 (Medium) `assertLedgerBalanced` is weaker than the ledger writer and does not reconcile accounts to the journal

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (429-459) vs `#validateEntries` (604-623) and `#postLedgerEntry` (147-257); `src/farmbench/engine/state/invariants.ts#assertLedger` (1137-1175).
- Why: the invariant checks only global debit/credit sums and per-posting sums. It does not (a) re-apply the writer's per-entry rules (known account, unique account per posting, positive safe-integer amount), (b) verify that each `accounts[]` row equals the sum of its journal entries, or (c) reject duplicate `onceKey`s. A hand-corrupted ledger with self-consistent totals but forged account rows passes and feeds `balanceSheetCents`/`profitAndLossCents` (496-514, 462-473) and NAV.
- Exact fix: extract the `validateEntries` body into an exported `validatePostingEntries` and call it for every posting inside `assertLedgerBalanced`; recompute per-account debits/credits from `ledger.postings` and compare with `ledger.accounts`; require unique non-empty `onceKey`s. Also validate each posting's `tick/day/phase` against `clockAtTick` and require `closedAtTick >=` every posting tick.
- Regression: positive - a posting with a negative entry, a repeated account, an unknown account, an account row disagreeing with the journal, or a duplicate `onceKey` each throws `TypeError`; negative - a writer-produced ledger (including a closed period) passes. Compatibility note: an old snapshot accepted under the weaker rule may now fail at restore; decide migrate-vs-grandfather before shipping.

## F-03 (Medium) Operating line and aggregate debt are not reconciled; several finance fields unvalidated

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants.ts#assertFinance` (1178-1233), `#assertLedger` (1166-1174); `src/farmbench/engine/state/finance-state.ts#FinanceState` (10-26).
- Why: `assertLedger` reconciles only `term_loan` to `finance.termLoans`. `finance.operatingLineCents` is never compared with the `operating_loan` account, and `finance.debtCents` is compared with nothing, so a persisted operating-line or debt figure can disagree with the journal. `taxPrepaidCents`, `taxLastFiled`, `taxAuditedYear`, `TermLoanState.microInterestChargedThroughDay`, and obligation `kind`/`dueDay` are unvalidated.
- Exact fix: in `assertLedger`, require `accountBalanceCents(ledger,'operating_loan') === finance.operatingLineCents` and `finance.debtCents === operatingLineCents + sum(termLoans.balanceCents)` (or the documented liability formula); validate the remaining optional fields as safe integers with day bounds, and add a small obligation validator (closed kind, dueDay 1..365, amount positive safe integer).
- Regression: positive - operating-line/account mismatch, debt mismatch, and `dueDay: 0` each throw; negative - the opening state and a state after `borrow_operating_line` pass.

## F-04 (Medium) Work-order records: dangling references, stale bindings and unbounded fields pass

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (835-964); `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState` (422-519), `#orderHoldsMachine`/`#orderHoldsOperator` (1742-1758).
- Why: the validator never checks `fieldId` against `state.fields`, never checks `machineId`/`operatorId` existence, and only requires bindings for `active`/`reserved`. A terminal, queued or paused_weather order may retain an id (stale binding), while `boundMachineIds`/`boundOperatorIds` ignore it, so occupancy views disagree with the raw record. `createdTick`, `startedTick`, `lastProgressTick`, `pausedDay`/`pausedYearIndex`, `dueDay`/`dueYearIndex`, `priority`, `switchHoursPending`, `areaRateAcH`, `totalDistanceKm`/`remainingDistanceKm`, `zones`/`zoneProgress`/`committedZones` consistency and `coverage.cellM`/`dirtyChunks` are unbounded or unchecked.
- Exact fix: in `assertWorkOrders` require a live `fieldId`; resolve `machineId`/`operatorId` against the fleet/crew; enforce the status<->binding table (terminal/queued unbound; `paused_operator` keeps operator; `paused_weather`/`paused_zone_blocked` keep machine, release operator); require `createdTick <= lastProgressTick <= clock.ticks`, `1 <= dueDay <= 365`, `0 <= switchHoursPending <= MAX_SWITCH_HOURS_PENDING`, `remainingDistanceKm <= totalDistanceKm`, `cellM in {1,5,10}`, `zoneProgress` keys ⊆ `zones` ids, `committedZones` ⊆ `zones` ids, and `sum(zones.acres) <= acres + 1e-9`.
- Regression: positive - an order naming a missing field/operator, a `complete` order with `machineId`, a future `createdTick`, and `remaining > total` each throw; negative - a freshly created, active and completed order pass.

## F-05 (Medium) Comparison-only range checks accept `NaN`/`Infinity` in many seams

- Evidence class: source-verified.
- File/symbol: see the table in [advanced-seams-and-persistence.md](advanced-seams-and-persistence.md#f-05-medium-comparison-only-numeric-checks-accept-non-finite-values); also `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` (210-276) and `#assertPoultryState` (279-326), and `src/farmbench/engine/state/invariants-extra.ts` sites at 873-879, 1039-1070, 1093-1106, 1121-1172, 1192-1207, 1224-1244, 1303-1353, 1549-1578, 1699-1716, 1733-1754, 1866-1880, 1909-1917, 1965-1968, 1987-1991.
- Why: expressions such as `value < 0 || value > max` are false for `NaN`, so a corrupt non-finite value passes the hub. `src/farmbench/core/canonical.ts:99-100` rejects non-finite numbers at hash/write time, so the failure surfaces later as an unattributed `TypeError` rather than naming the owning subsystem; in memory, gates that compare with the value silently stop working.
- Exact fix: replace each comparison-only row with the module's finite-aware pattern (`Number.isFinite(value) && value >= min && value <= max`), as `invariants-advanced-systems.ts:1174-1226` already does; where a counter is integral, use `Number.isSafeInteger`.
- Regression: positive - for each listed seam, `NaN` in the named field throws a `TypeError` naming that seam/entity; negative - the same field at min/max and a normal opening state pass.

## F-06 (Low) Domain-capability guard is tautological and throws an untyped `Error`

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/active-domains.ts#domainCapabilityMap` (49-107), `#assertDomainCapabilities` (110-117); `src/farmbench/tools/tool-codes.ts#classifyToolError` (944-958).
- Why: `enabled` and `present` are derived from the same state expressions for every row, so `enabled && !present` is unreachable for well-typed state; the documented "fails if a dependent system runs without its domain" cannot fire. If it did, the bare `Error` classifies as `HARNESS_ERROR` with `harness: true`, attributing a configuration problem to the harness. It is called only from the facade (220, 280, 338), not from the hub or dispatcher.
- Exact fix: make `present` derive from independent evidence (e.g. required arrays actually populated, or a specific seam object), keep `enabled` from the capability decision, and throw a `FarmBenchError` with a registered code (add it to `ERROR_CODES` and `ERROR_MESSAGES`) or call it only as a harness assertion with a documented `HarnessError`.
- Regression: positive - a state claiming livestock enabled while the herd array is absent yields a typed, non-harness rejection; negative - the opening state and a state with one herd pass.

## F-07 (Low) Post-handler invariant violation is reported as agent validation

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts` (1538-1554); policy at `src/farmbench/tools/tool-codes.ts#classifyToolError` (944-958).
- Why: a handler that returns corrupt state is a programming fault, but the envelope is `VALIDATION_ERROR` (agent-shaped), the round is charged and no harness fault is recorded (`pushHarnessError`, 999-1005, is not called on this path). `lat.md/error-model.md:15` assigns `VALIDATION_ERROR` to agent input and `HARNESS_ERROR` to programming faults that fail the attempt.
- Exact fix: decide attribution explicitly. For a true harness fault, record `harnessFaultFrom(error, 'invariant:post-handler')` and return `HARNESS_ERROR` with `harness: true` (accepting attempt-level failure). To keep the attempt scoreable, add a dedicated canonical code/attribution field instead of reusing `VALIDATION_ERROR`.
- Regression: positive - a handler returning corrupt state records exactly one harness fault and commits no state; negative - a malformed argument still returns `VALIDATION_ERROR` with no harness fault.

## F-08 (Low) Catalog-reference reachability guard is not applied at per-call dispatch

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts:396` (session boot only) and 1538-1554 (per-call commit); `src/farmbench/engine/facade.ts:307,319,349`; docs `lat.md/state-seams.md:37-43`.
- Why: the docs say the guard runs at dispatch, but the per-call commit path checks only `assertStateInvariants`. A handler returning catalog-aliased state commits to the session (and any handler-side persistence) until the next facade transition rejects it, without naming the tool.
- Exact fix: call `assertNoCatalogReferences(nextState, session.run.catalog)` beside the invariant check at 1538, or apply `detachCatalogReferences` at the commit as the facade does.
- Regression: positive - a stub handler returning a catalog leaf is rejected and nothing commits; negative - a structurally cloned value commits.

## F-09 (Low) Coverage validator does not cross-check mask, acres, zones or dirty chunks

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (1406-1479).
- Why: the caps, ordering and pairwise overlap are now enforced (good), but `doneAcres` is not checked against the mask implied by `doneRuns`, `cellM` is not restricted to 1/5/10, `dirtyChunks` is unvalidated, and `zones`/`zoneProgress`/`committedZones` are not cross-referenced. An order can report `doneAcres = acres` with an empty run list, or a committed zone id that no longer exists.
- Exact fix: when `cellM` is 1/5/10, derive mask acres from `doneRuns` on a grid sized from `order.acres` and require agreement within one cell; otherwise require a legacy-band marker. Require `cellM in {1,5,10}` or a documented `legacy` flag, bound `dirtyChunks` to grid chunk count and uniqueness, and require `zoneProgress`/`committedZones` keys to be a subset of `zones` ids.
- Regression: positive - `doneAcres` disagreeing with the runs, an unknown committed zone, and a duplicated dirty chunk each throw; negative - a one-zone legacy order and a multi-zone masked order produced by `advanceWorkOrder` pass.

## Verified strengths (no finding)

- The hub is a single entry point and composes dozens of domain checks in a fixed order (`invariants.ts:121-211`), and it is wired to the tick (`tick.ts:109-118`), the dispatcher commit (`dispatcher.ts:1538-1554`), the facade (`facade.ts:218,278,333-339`) and snapshot reads (`snapshot-storage.ts:344`).
- Clock reconstruction, id uniqueness, non-negative sweeps, storage capacity/unit checks, elevator ticket uniqueness, insurance claim gating, apiary contract settlement arithmetic, waste spill clocks, manure mass conservation, water-right limits and the advanced-systems validator are structural and finite-aware.
- The dispatcher discards a rejected candidate state before committing the session, and the batch path snapshots/restores every mutable seam plus the durable store checkpoint (`session-snapshot.ts:67-168`).
