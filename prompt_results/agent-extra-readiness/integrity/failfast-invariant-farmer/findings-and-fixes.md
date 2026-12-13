# Findings and fixes (ranked)

Counts: **Critical 0, High 1, Medium 4, Low 6.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed** (no dispatcher probe, test suite or model provider authorized). "Accepted today" means the validator's own source cannot reject the value, proven by inspection.

## F-01 (High) Org-hierarchy invariant validates a healed view, never the persisted manager link

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/delegation.ts#managerFor` (79-86), `#orgChart` (109-128), `#assertOrgHierarchy` (146-181); reached from `src/farmbench/engine/state/invariants-extra.ts#assertDelegationState` (663-734) and the hub (`invariants.ts:143`).
- Why: `managerFor` replaces an absent, self-referential or non-supervising stored `managerId` with `W-owner` *before* `orgChart` builds the nodes `assertOrgHierarchy` checks. A persisted `workerSeams[].managerId` naming an unknown worker, a non-foreman, or the worker itself is never rejected; over-span is measured against the healed parent; a cycle through a non-supervisor collapses to the owner. The documented guarantee ("rejects ... unknown managers, non-foreman supervisors, and over-span") is not what the code enforces.
- Exact fix: add a raw-seam pass in `assertOrgHierarchy` before healing: for every `workerSeams` entry with a `managerId`, require the manager to exist among employed workers (or `W-owner`), be a foreman (owner exempt), not equal the worker, and keep the raw direct-report count within span. Keep the healed chart for display/dispatch.
- Regression: positive - `workerSeams: [{workerId: 'W-2', managerId: 'W-999'}]` throws `TypeError`; self-managed foreman, hand managed by a non-foreman, and a foreman with six raw reports each throw. Negative - the owner-led flat crew and a valid foreman with five reports pass.

## F-02 (Medium) `assertLedgerBalanced` is weaker than the ledger writer and does not reconcile accounts to the journal

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (429-459) vs `#validateEntries` (604-623) and `#postLedgerEntry` (147-257); `src/farmbench/engine/state/invariants.ts#assertLedger` (1137-1175).
- Why: the invariant checks only global debit/credit sums and per-posting sums. It does not (a) re-apply the writer's per-entry rules (known account, unique account per posting, positive safe-integer amount), (b) verify each `accounts[]` row equals the sum of its journal entries, or (c) reject duplicate `onceKey`s. A hand-corrupted ledger with self-consistent totals but forged account rows passes and feeds `balanceSheetCents`/`profitAndLossCents` and NAV.
- Exact fix: extract the `validateEntries` body into an exported `validatePostingEntries` and call it per posting inside `assertLedgerBalanced`; recompute per-account debits/credits from `ledger.postings` and compare with `ledger.accounts`; require unique non-empty `onceKey`s; validate posting tick/day/phase against `clockAtTick`.
- Regression: positive - a posting with a negative entry, repeated account, unknown account, an account row disagreeing with the journal, or duplicate `onceKey` each throws; negative - a writer-produced ledger (including a closed period) passes.

## F-03 (Medium) Operating line and aggregate debt are not reconciled; several finance fields unvalidated

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants.ts#assertFinance` (1178-1233), `#assertLedger` (1166-1174); `src/farmbench/engine/state/finance-state.ts#FinanceState` (10-26).
- Why: `assertLedger` reconciles only `term_loan` to `finance.termLoans`. `finance.operatingLineCents` is never compared with the `operating_loan` account and `finance.debtCents` is compared with nothing. `taxPrepaidCents`, `taxLastFiled`, `taxAuditedYear`, `TermLoanState.microInterestChargedThroughDay`, and obligation `kind`/`dueDay` are unvalidated.
- Exact fix: in `assertLedger`, require `accountBalanceCents(ledger,'operating_loan') === finance.operatingLineCents` and `finance.debtCents === operatingLineCents + sum(termLoans.balanceCents)`; validate the remaining optional fields as safe integers with day bounds; add an obligation validator.
- Regression: positive - operating-line/account mismatch, debt mismatch, `dueDay: 0` each throw; negative - opening state and state after `borrow_operating_line` pass.

## F-04 (Medium) Work-order records: dangling references, stale bindings and unbounded fields pass

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (835-964); `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState` (422-519).
- Why: the validator never checks `fieldId` against `state.fields`, never checks `machineId`/`operatorId` existence, and only requires bindings for `active`/`reserved`. A terminal, queued or paused order may retain an id while `boundMachineIds`/`boundOperatorIds` ignore it, so occupancy views disagree with the raw record. `createdTick`, `lastProgressTick`, `pausedDay`, `dueDay`, `priority`, `areaRateAcH`, `remainingDistanceKm`, `zoneProgress`/`committedZones` consistency and `coverage.cellM`/`dirtyChunks` are unbounded or unchecked.
- Exact fix: require a live `fieldId`; resolve `machineId`/`operatorId` against fleet/crew; enforce the status<->binding table; require `createdTick <= lastProgressTick <= clock.ticks`, `1 <= dueDay <= 365`, `remainingDistanceKm <= totalDistanceKm`, `cellM in {1,5,10}`, `zoneProgress`/`committedZones` keys ⊆ `zones` ids.
- Regression: positive - order naming a missing field/operator, a `complete` order with `machineId`, future `createdTick`, `remaining > total` each throw; negative - fresh, active and completed orders pass.

## F-05 (Medium) Comparison-only range checks accept `NaN`/`Infinity` in delegated validators

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` (210-276) - `event.head < 0`, `control.conditionPct < 0 || > 100`, `beddingConditionPct`, `pestCount`; also `#assertPoultryState` (279-326) and the `invariants-extra.ts` sites listed by the prior probe audit (873-879, 1039-1070, 1093-1106, 1121-1172, 1192-1207, 1224-1244, 1303-1353, 1549-1578, 1699-1716, 1733-1754, 1866-1880, 1909-1917, 1965-1968, 1987-1991).
- Why: `value < 0 || value > max` is false for `NaN`, so a corrupt non-finite value passes the hub. `src/farmbench/core/canonical.ts` rejects non-finite numbers at hash/write time, so the failure surfaces later as an unattributed `TypeError`; in memory, gates comparing with the value silently stop working.
- Exact fix: replace each comparison-only row with the finite-aware pattern (`Number.isFinite(value) && value >= min && value <= max`), as `invariants-advanced-systems.ts` already does; use `Number.isSafeInteger` for counters.
- Regression: positive - `NaN` in each named field throws a `TypeError` naming that seam; negative - min/max and a normal opening state pass.

## F-06 (Low) Day-phase ticks bypass the hub; the cheap summary tier is env-gated off

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/facade.ts#endPhase` (333-346); `src/farmbench/engine/tick.ts#runTick` (109-118), `FARMBENCH_VALIDATE_SUMMARY` (17-18); consumer `scripts/bench/tick-bench.ts:266`.
- Why: only the Night-close tick runs the full hub by default (documented trade-off: O(state) scan cost). Dawn/morning/afternoon mutations are unchecked until Night, and the O(1)-ish `assertSummaryInvariants` that could cover them is behind an environment flag. `validate: false` is a public option; a shipped script uses it for all phases.
- Exact fix: call `assertSummaryInvariants` unconditionally on every tick; keep the full hub at Night close and `validateAlways`. If `validate: false` remains public, document it as benchmark-only or require it to imply the summary tier.
- Regression: positive - a day tick that corrupts cash/ledger equality is rejected by the summary tier immediately; negative - a normal day tick and the tick-bench path pass.

## F-07 (Low) Canonical envelope codec has no production caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/canonical.ts#toCanonical` (17-22), `#parseCanonicalEnvelope` (35-60), `#encodeCanonical` (25-27), `#hashCanonical` (30-32), `#roundTripCanonical` (63-67); non-test consumer only `src/farmbench/engine/state/model-canonical.ts:53-77`, whose callers are property tests.
- Why: the persistence boundary uses `core/canonical.ts` directly (`snapshot-storage.ts:335`); no reload passes through `parseCanonicalEnvelope`. The docs acknowledge this (`lat.md/state-model.md#Canonical envelopes`), but a published parser with no boundary caller is exactly the "published helper with no caller" case.
- Exact fix: annotate the module `@intentional-unwired` (like `executeCommand`) or wire `parseCanonicalEnvelope` into one real boundary; do not add a second serialization authority.
- Regression: n/a (documentation/annotation) or a round-trip test at the chosen boundary.

## F-08 (Low) Post-handler invariant violation is reported as agent validation

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts` (1538-1554); policy `src/farmbench/tools/tool-codes.ts#classifyToolError` (944-958); `lat.md/error-model.md#Error taxonomy`.
- Why: a handler returning corrupt state is a programming fault, but the envelope is `VALIDATION_ERROR` (agent-shaped), the round is charged and no harness fault is recorded (`pushHarnessError` is not called on this path).
- Exact fix: record `harnessFaultFrom(error, 'invariant:post-handler')` and return `HARNESS_ERROR` with `harness: true`, or add a dedicated canonical code/attribution field instead of reusing `VALIDATION_ERROR`.
- Regression: positive - corrupt handler state yields one harness fault and commits nothing; negative - malformed arguments still yield `VALIDATION_ERROR` with no harness fault.

## F-09 (Low) Catalog-reference reachability guard is not applied at per-call dispatch

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts:396` (session boot only) vs 1538-1554 (per-call commit); `src/farmbench/engine/facade.ts:307,349`.
- Why: the per-call commit path checks only `assertStateInvariants`. A handler returning catalog-aliased state commits to the session until the next facade transition rejects it, without naming the tool.
- Exact fix: call `assertNoCatalogReferences(nextState, session.run.catalog)` beside the invariant check at 1538, or apply `detachCatalogReferences` at commit as the facade does.
- Regression: positive - a stub handler returning a catalog leaf is rejected and nothing commits; negative - a structurally cloned value commits.

## F-10 (Low) `applyFieldZones` facade mutation has no hub check

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/facade.ts#applyFieldZones` (361-389); `src/farmbench/engine/field-zones.ts#createFieldZones` (465-525, zone-shape check at 494). Callers: `tests/unit/land-fixes-zones-advisories.test.ts` only.
- Why: the function returns a mutated `FarmRun` without `assertStateInvariants`, so a public mutation surface bypasses the hub. The agent-facing zone tool is gated (it goes through the dispatcher), so this is a latent API defect rather than an agent-visible one.
- Exact fix: run `assertStateInvariants` (plus `assertDomainCapabilities`) before returning, as `restoreRun`/`createRun` do; or make it internal/test-only.
- Regression: positive - a plan that violates a hub rule throws; negative - the existing zone tests pass unchanged.

## F-11 (Low) Coverage validator does not cross-check mask, acres, zones or dirty chunks

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (1406-1479).
- Why: caps, ordering and pairwise overlap are enforced, but `doneAcres` is not checked against the mask implied by `doneRuns`, `cellM` is not restricted to 1/5/10, `dirtyChunks` is unvalidated, and `zoneProgress`/`committedZones` keys are not cross-referenced with `zones`. An order can report `doneAcres = acres` with an empty run list.
- Exact fix: derive mask acres from `doneRuns` on a grid sized from `order.acres` and require agreement within one cell when `cellM` is 1/5/10; require `cellM` in the published set or a legacy marker; bound `dirtyChunks`; require zone keys ⊆ `zones` ids.
- Regression: positive - `doneAcres` disagreeing with runs, an unknown committed zone, duplicated dirty chunk each throw; negative - a legacy one-zone order and a masked multi-zone order pass.

## Verified strengths (no finding)

- The hub is a single entry point composing dozens of domain checks in a fixed order (`invariants.ts:121-211`), wired to tick (`tick.ts:116-118`), dispatcher commit (`dispatcher.ts:1538-1554`), facade (`facade.ts:218,278,333-339`), effects (`effects.ts:115`), scheduler (`scheduler/index.ts:1549`) and snapshot reads (`snapshot-storage.ts:344`).
- The dispatcher discards a rejected candidate before committing the session.
- The persisted-read boundary hash-checks and hub-checks every snapshot before use (`snapshot-storage.ts:328-350`).
