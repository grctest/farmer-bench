# 7. Repair and parts

## Scope

Repair restores condition and clears grounding for a price and a delay;
`repairToolEntries` exposes the path; debits post once; a second claim in the
same tick fails safely.

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Provider-visible repair entry | `machinery-repair.ts#repairToolEntries` (line 53), tool `repair_machine` (order 46, phase `M/A/E`, no placeholder) | source-verified | pass |
| Any machine including the header can be repaired | Handler looks up `machineId` in `state.machinery.machines`; no kind filter | source-verified | pass |
| Down time from persisted damage | `repairDowntimeDays` (`machinery.ts:1059`) from `conditionGain`, stock, peak, express, vendor; `machineRepairQuote` (line 1191) returns `days` | source-verified | pass |
| Parts and labour debited once | `repair_machine` uses `machineRepairQuote` + `postLedgerEntry`; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`; yard consumes a `spare-parts` lot | source-verified | pass |
| Second claim refused | `REPAIR_ALREADY_PENDING` when `outOfService && readyTick > ticks` | source-verified | pass |
| Broken header reachable | No availability predicate on `repair_machine`; grounded/out-of-service machine remains in state | source-verified | pass |
| Repair observable | `get_machinery_status` exposes `readyTick`, `repairTimeDays`, `partsStatus`, `repairVendor`, `repairResumeWorkOrderIds` | source-verified | pass |
| Repair restores and resumes | `repairMachine` (`machinery.ts:453`) heals condition; `pausedWorkOrderIdsForMachine` resumes on completion | source-verified | pass |
| Committed expectations | `equipment-grain-header-20ft.test.ts` F-07b | committed-artifact | expectation only |

## Full trace

- **Exposed tool:** `repair_machine` (order 46) and `repair_structure` (46.5,
  filtered from the same array; the machine entry is directly live).
- **Handler:** `machinery-repair.ts` validates machine, condition gain, vendor,
  parts-in-stock, worker skill/fatigue for yard repair, and the once pending
  guard.
- **Engine mutation:** `repairMachine` sets condition, recomputes resale via
  `withRecomputedResale`, sets `outOfService`/`readyTick`, `repairVendor`,
  `repairResumeWorkOrderIds`.
- **Scheduler/Night:** `createMachinerySystem` clears out-of-service when the
  ready tick elapses and resumes paused orders.
- **Persisted state:** `condition`, `outOfService`, `readyTick`,
  `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`.
- **Observation/alert:** `get_machinery_status`; repair refusal codes name
  `repair_machine` as the enabling tool where applicable.
- **Ledger/NAV:** `repairs` debit / `cash` credit (labour) and inventory credit
  for parts; NAV uses the recomputed resale.
- **Evidence class:** source-verified.

## Stage verdict

**Fully functional (source-verified).** Repair is live, priced, delayed,
once-keyed and observable. The grounded-header availability issue belongs to
GH-03 (binding bypass), not to the repair path itself.
