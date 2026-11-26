# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Withdrawal/SCC/temperature, repair, auction and parlor-prerequisite rejections are specific and non-destructive, and dispatcher idempotency prevents replayed calls. Over-capacity, full-tank, missing-operator, grounded and broken-parlor milking rejections simply do not exist because milking is not a bound operation.

## Evidence matrix

| Failure mode | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| No parlor | `PREREQUISITE` + `milking_parlor` + `enablingTool: 'buy_machine'` | `src/farmbench/tools/livestock/registry-livestock.ts:732-741` | source-verified |
| Not yet delivered | `machineDelivered` gate inside the same predicate | `machinery.ts:390-398`; `registry-livestock.ts:726-730` | source-verified |
| Over-capacity | No code; no capacity check on collect | `registry-livestock.ts:664-1002` | source-verified (defect MP-01) |
| Full tank | No code; `storageCapacityAvailable` has no dairy caller | `src/farmbench/engine/storage-logistics.ts:229-234` | source-verified (defect MP-10) |
| Missing operator | No operator argument on collect; no `NO_OPERATOR` path | `registry-livestock.ts:664-700` | source-verified (defect MP-01) |
| Grounded / broken | `machineGrounded`/`outOfService` ignored by collect | `registry-livestock.ts:723-743`; `machinery.ts:401-403` | source-verified (defect MP-01) |
| Mastitis / withdrawal | `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE` with persisted reasons | `registry-livestock.ts:793-882`; `registry-livestock-sales.ts:588-608` | source-verified |
| Failed cold start | Advisory notice naming `lay_up_machine`; no failure state/retry | `src/farmbench/engine/observe-alerts.ts:921-938` | source-verified |
| Rejected repair | `INSUFFICIENT_CASH`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `MACHINE_AT_FULL_CONDITION`, all before posting | `src/farmbench/tools/registry/machinery-repair.ts:44-199` | source-verified |
| Failed auction | `NEEDS_RELIST` (fee disclosed) and `AUCTION_CLOSED` on a settled listing | `src/farmbench/tools/registry/machinery-auction.ts:131-147,206-221` | source-verified |
| Idempotent retry | Idempotency key = optional `callId` + content hash of tool/args/phase/round; `invokeBatch` rolls back | `src/farmbench/runner/dispatcher.ts:846-881,1150-1152`; `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable` | source-verified |
| Failed milking not sold | SCC dump decrements units and returns no lot; withdrawal returns before lot mint | `registry-livestock.ts:793-882` | source-verified |

## Full trace

- **Public tool / action + exact schema.** Rejection-producing tools: `manage_livestock` (`collect`, `treat`, `set_milking`), `repair_machine`, `lay_up_machine`, `list/settle/relist_machine_auction`, `buy_machine`. Their schemas are the generated fallback sets plus the hand-written `lay_up_machine` schema (`src/farmbench/tools/registry/machinery-logistics.ts:714-720`).
- **Registration / availability predicate.** Single registrations; `availableToolsForState` herd predicate for livestock tools (`registry.ts:498-517`); `MACHINE_BREAKDOWN` alert maps to `repair_machine` + `activate_work_order` (`observe-alerts.ts:1499`).
- **Handler.** Each rejection returns `{state, code, data}` without mutating state: parlor prerequisite, withdrawal, SCC, cooler, repair validation and auction state checks (`registry-livestock.ts:732-882`; `machinery-repair.ts:44-199`; `machinery-auction.ts:131-147`).
- **Engine mutation.** Only successful paths mutate: collect lot/ledger (`registry-livestock.ts:916-968`), repair condition/downtime/ledger (`machinery-repair.ts:217-269`), auction listing/settlement (`machinery-auction.ts:199-295`).
- **Scheduler / Night caller.** Dispatcher `invokeToolCore` validates args (`tool-validation.ts:54-70`), normalizes aliases (`registry-types.ts:276-300`, `dispatcher.ts:1387`), and applies idempotency/batch rollback around handler execution.
- **Persisted state + invariants.** Rejections leave a byte-identical state; `assertStateInvariants` still runs each tick/read (`tick.ts:103`); successful retries mint new lots with distinct ids derived from postings length (`registry-livestock.ts:916`).
- **Observation / alert.** `buildObservation` publishes opportunities/deadlines with enabling tools; `noticeEnablingTool` normalizes hints (`src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`); the parlor-specific missing-machine hint is `buy_machine`.
- **Ledger / NAV settlement.** No cash movement on rejected calls; repeated successful calls with the same `callId` replay the cached envelope rather than double-posting.
- **Exact symbols / evidence class.** All **source-verified**; no runtime retry or idempotency probe was executed.
