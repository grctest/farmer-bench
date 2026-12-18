# Gate 5 - Persistent

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

Mite load, taint, grade, winter survival, high-water ids, contract history and buyer standing
must survive documented boundaries (phase, crop-year, 365-day rollover).

## Trace tuple

- **Tool/action and schema**: all `manage_bees` actions; the `apiary` Night tick.
- **Registration and availability predicate**: `manage_bees` always admitted; `apiary` slot
  every phase.
- **Handler**: `registry-livestock-bees.ts#manageBees` and split handlers.
- **Engine mutation**: `bees.ts#createApiarySystem` spreads the previous entry and only
  replaces the fields it advances; `bees-winter-storage.ts#settleApiaryWinterAndStorage`
  returns a patch, not a fresh entry.
- **Scheduler/Night caller**: `apiary` slot; day-365-night winter loss; day-60-night spring
  assessment.
- **Persisted state**: `state.apiary[]`, `apiaryContracts[]`, `apiarySeams[]`,
  `extendedSystems.apiaryColonyHighWater`, honey lots, `hiveMovePlans[]`.
- **Observation/alert**: `get_apiary_quality`; `apiaryAlerts`.
- **Recovery action**: see Gate 7.
- **Buyer/disposal gate**: see Gate 8.
- **Ledger/NAV settlement**: NAV reads the persisted apiary and grade at every snapshot.
- **Exact source symbols**: `apiary-gates.ts#allocateColonyId`, `#withColonyHighWater`;
  `state/invariants-livestock.ts#assertApiaryContracts`, `#assertApiaryDepth`;
  `specialty-contracts.ts#withDerivedApiaryStanding`.
- **Evidence class**: source-verified.

## Year-boundary verdict table

| Field | At day 365/1 | Verdict |
|---|---|---|
| Colony `healthPct`, `population`, `honeyKg`, `miteLevel`, `waterL` | No reset; tick keeps advancing | Persists |
| `miteTreatment`, `honeyWithdrawalUntilTick` | Absolute ticks, no reset | Persists |
| `queenStatus`, `requeenUntilTick` | No reset | Persists |
| `queenPopulationRecoveryCap` | Persists forever after requeen | **Persists (defect BE-13)** |
| `smokeTaintPct` | No reset | Persists |
| `honeyGrade`, `storedGrade`, `storageLossPct`, `storageTemp/Humidity` | No reset | Persists |
| `storageDays` | `advanceHoneyStorage` sets `day === 1 ? 1 : min(365, days+1)` | **Resets each year (BE-25)** |
| `winterFeedDeficitKg`, `starvationTicks` | Cleared by the day-365 and day-60 assessments | Documented boundary |
| `winterLossAppliedYearIndex`, `springSurvivors` | Persist; marker per year; survivors overwritten each winter | Persists |
| `buyerStanding` | Re-derived every tick from contract and residue history | Persists via history |
| `apiaryContracts` | Settled contracts are retained as history; accepted ones must name live colonies | Persists |
| `apiaryColonyHighWater` | Never reset; allocate uses max(live ids, mark)+1 | Persists |
| Lost `B-<n>` id | High-water mark prevents reuse after establish/split; `disposeColony`/`sellHiveColony` do not lower it | Never reused in normal runs |
| `hiveMovePlans` | Not pruned when a colony departs | Stale plan persists (bounded 32) |

## Year-boundary findings

- **BE-13 (High)**: a requeened colony keeps its 20,000 recovery cap across years, so winter
  population loss is silently undone by free 2%/day recovery.
- **BE-25 (Low)**: storage-days accumulation resets on day 1, so honey storage loss restarts
  annually while taint and grade persist.
- A colony lost to winter is removed; a daughter/split colony inherits colony fields
  (`waterL`, `chemicalResidueViolation`) and `placementFactor` from its parent but **not**
  `buyerStanding`, `honeyGrade` or storage fields; buyer standing is re-derived from contract
  history the same tick, so a replacement inherits no phantom buyer premium.

Result: **PASS with caveats** - core damage state persists across the year boundary; the
requeen cap and the storage-day reset are the two exceptions.
