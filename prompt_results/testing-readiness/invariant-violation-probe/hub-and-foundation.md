# Hub and foundation

The invariant hub is one fail-fast gate; foundation seams and the supervisor hierarchy are its broadest structural checks. Overall result: **partially functional** because the hierarchy check validates a normalized view instead of the persisted value.

Docs: [[invariants#Invariants#Invariant hub]], [[invariants#Invariants#Foundation and extra]], [[simulation#Simulation core#Farm state and invariants]], [[state-seams]], [[state-model#State model#Active domains]], [[scheduler#Work scheduling#Supervisor hierarchy]], [[error-model#Error model#Error taxonomy]].

## Hub composition

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (lines 121-211) enforces `schemaVersion === 1` first (122-124), then calls, in fixed order:

1. Cross-cutting: `assertClock` (125), `assertUniqueIds` (126), `assertMachineInstallSeam` (127), `assertNonNegative` (128), `assertMemoryState` (129), `assertFinance` (130), `assertInsuranceState` (131), `assertLand` (132), `assertLeaseRentObligations` (133).
2. Seams: `assertConditions` (134) through `assertTillageState` (155) from `invariants-extra.ts`.
3. Domains: `assertLivestock` (156), `assertPoultryState` (157), `assertPredationState` (158), `assertApiaryContracts` (159), `assertFoodSafetyState` (160), `assertEvents` (161), `assertMarket` (162), `assertElevatorSettlements` (163), `assertStorageAssignments` (164), `assertStructureReferences` (165), `assertLedger` (166), `assertComplianceState` (167), `assertWasteState` (168), `assertScheduledItems` (169), `assertAidFilings` (170), `assertWorkOrders` (171).
4. Per-order coverage: each `order.coverage` is wrapped so the error says `work order <id> coverage is invalid: ...` (172-181) — the one place the hub itself adds an entity label.
5. Remaining domains: `assertSoils` (182), `assertFieldChemicalState` (183), `assertCropStands` (184), community/food-bank/reputation/standing-reload/subscriptions (185-190), forage/consultation/advice (191-193), manure storage + mass conservation (194-195), water/shop/market-rhythm/greenhouse/harvest-logistics/herd-work/care (196-202), certifications (203), sensing/marketing/water (204), foundation seams (205), advanced systems (206), infrastructure/bin/drying (207-209), co-op (210).

Attribution: every leaf throws `TypeError` (or `RangeError` for coverage) with a subsystem- or entity-specific message, so `classifyToolError` (`src/farmbench/tools/tool-codes.ts#classifyToolError`, 944-958) maps an unexpected throw to `HARNESS_ERROR`, while the dispatcher's explicit invariant catch returns `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'` (see [recovery-and-transactions.md](recovery-and-transactions.md)).

Wiring (source-verified): `src/farmbench/engine/tick.ts#runTick` (109-118) validates after systems by default; `src/farmbench/engine/facade.ts#endPhase` (333-339) resolves the cadence to Night-only unless `validateAlways`, validates the incoming state, passes `validate` into `runTick`, and `createRun`/`restoreRun` validate at 218/278; `src/farmbench/runner/dispatcher.ts` validates each mutating call's candidate state at 1538-1554; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` validates on read at 344.

### Checked, and sound

- `assertClock` (1236-1258) reconstructs year/day/phase from `clock.ticks` via `clockAtTick` and rejects contradictory triples; it also bounds day to 1..365 and phase to `PHASES`.
- `assertUniqueIds` (1261-1348) dedupes twelve collections plus bound machine/attachment/operator ids, and rejects a `workOrderIdSequence` behind live ids.
- `assertNonNegative` (1419-1546) sweeps money/quantity fields as safe integers (fractional work-order acres and field acres excepted) and rejects negative/unsafe values; `finance.cashCents` is intentionally allowed to be negative but must be a safe integer.
- `assertMachineInstallSeam` (1391-1409) rejects a machine installed on an unknown field and a negative/non-finite application rate.
- `assertStorageAssignments` (741-832) checks bin-prep clock completeness (657-681), wet-holding clock completeness and dry-lot clock clearing (750-795), storage-unit match, missing structures, and per-structure capacity.
- `assertStructureReferences` (728-738) rejects machine `layUpStructureId` pointing at a sold structure.
- `assertElevatorSettlements` (692-719) rejects duplicate ticket ids and malformed/negative cents.
- `assertFoodSafetyState` (382-435) bounds holds and the residue reason vocabulary. Gap (low): it accepts contradictory `passed`/`reason` pairs (e.g. `passed: true, reason: 'RESIDUE'`) because it validates each field independently; a cross-field rule would close that.

### Checked, but incomplete

- `assertFinance` (1178-1233) validates term loans, defaulted-loan retention, property-tax counters and mandatory-payment failure. It never reconciles `finance.debtCents` or `finance.operatingLineCents` to the ledger or to the loans; only `term_loan` is reconciled in `assertLedger` (1166-1174). `taxPrepaidCents`, `taxLastFiled`, `taxAuditedYear` and `TermLoanState.microInterestChargedThroughDay` are not validated at all. See `F-03`.
- Obligations (`state.obligations`) have no owning validator: only ids (1270-1279) and `amountCents` (1489-1492) are swept. `kind`, `dueDay` and the year component are unchecked. Low.
- `assertTaskSeams` (`invariants-foundation.ts:581-634`) bounds task day 1..365 but not `yearIndex <= clock.yearIndex`; a future-dated ticket is accepted. Low.

## Supervisor hierarchy

Contract: [[scheduler#Work scheduling#Supervisor hierarchy]] says `assertOrgHierarchy` "rejects cycles, unknown managers, non-foreman supervisors, and over-span".

Source: `src/farmbench/engine/delegation.ts#managerFor` (79-86) returns `ORG_OWNER_ID` whenever the stored `workerSeams[].managerId` is absent, equals the worker itself, or names a worker that `canSupervise` cannot supervise. `orgChart` (109-128) builds nodes from that healed value, and `assertOrgHierarchy` (146-181) inspects only those nodes. Consequences:

- An unknown manager id, a non-foreman manager, or a self-managed worker in persisted state is silently displayed/treated as owner and **passes** the invariant (`F-01`).
- The over-span test (166-168) counts direct reports of the healed manager, so stored links that would exceed a foreman's span are not rejected; they are re-parented to the owner instead.
- Cycles are still caught (170-180) when every node in the cycle is a foreground supervisor, because healing stops at a valid supervisor; a cycle through a non-supervisor collapses to the owner and is hidden.
- Duplicate `W-owner` among employed workers is rejected (147-153).
- `assignReport` (184-214) validates `canSupervise`, availability and span before writing, then runs `assertOrgHierarchy(next)`; legal tool calls cannot create the bad links, but persisted corruption or another writer can, and the gate will not see it.

No invariant validates `WorkerSeamState.managerId` directly (`grep managerId src/farmbench/engine/state/*.ts` hits only the type declarations at `foundation-seams.ts:392,486`).

## Active domains

Contract: [[state-model#State model#Active domains]] says `assertDomainCapabilities` "fails if a dependent system runs without its domain".

Source: `src/farmbench/engine/active-domains.ts` (49-117). For every row, `enabled` and `present` are computed from the same state expression (e.g. livestock enabled iff `state.livestock.length > 0`, present iff `Array.isArray(state.livestock)`), so `enabled && !present` is unreachable for well-typed state. The guard is therefore tautological, and it throws a bare `Error` (113), which `classifyToolError` treats as a harness fault. It is called only from the facade (220, 280, 338), not from the hub or the per-call dispatcher. Recorded as `F-06` (low): latent taxonomy defect, no live misattribution.
