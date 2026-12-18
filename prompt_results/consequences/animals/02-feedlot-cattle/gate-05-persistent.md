# Gate 5 - Persistent

**Verdict: Pass with one gap (source-verified).** Health, weight, disease, quarantine, withdrawal,
pen condition, test results and removal history live on persisted herd/lot state and survive tick,
phase and year boundaries. One liability - the disposal clock - can be erased by removing the herd
row.

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | Any mutation before `end_day`; observation after rollover via `get_herd_status`, `get_livestock_movements`, `get_food_safety_status` |
| Registration/availability predicate | `M/A/E` mutations; reads `'*'` |
| Handler | As gates 2-4 |
| Engine mutation | `clock.ts#advancePhase` rolls `day 365 -> yearIndex + 1, day 1` with no herd reset; absolute-day helpers (`absoluteRunDay`, `absoluteDay`) compare across years |
| Scheduler/Night caller | `scheduled` items carry `dueYearIndex`/`dueDay`; `settleDueProcessing` compares absolute ordinals; `processorSlotLedger` keys include the year |
| Persisted state | `HerdState` fields (disease, treatments, `quarantineUntilDay` as an absolute ordinal, `vaccinations` with absolute expiry, `predation.beddingConditionPct`, `conditionScoreHistory`, `movements`), lot `residueTestResult`/`grade`/`processingQuality`/`processedFromLotId`, `extendedSystems.processorSlotLedger`/`processorDeliveryUsage` |
| Observation/alert | Same readouts after rollover; `herdWithdrawalClocks` converts absolute ticks to days |
| Recovery action | Paid actions that clear each stamp (treat, vet, dispose, clean) |
| Buyer/disposal outlet | Gates read the persisted stamp, not the calendar year |
| Ledger/NAV settlement | Absolute-tick withdrawal; scheduled receivable due in the next year still settles into cash; `postLedgerEntry` once-keys survive the year |
| Source and evidence class | Symbols above; **source-verified** |

## Year-boundary assertions (source-derived)

- No code path clears `disease`, `treatments`, `quarantineUntilDay`, `clinicalSick`, `predation`,
  `conditionScoreHistory` or `manureKg` at day 365. `advancePhase` only increments the clock.
- `quarantineUntilDay` is stored as `yearIndex * 365 + day` (`quarantineHerd`), so it is compared
  on an absolute ordinal, not a day-of-year.
- Vaccination expiry uses `expiresYearIndex`/`expiresDay`; coverage drops when the absolute day
  passes, not at a year reset.
- A `processing` receivable booked in year 0 for day 4 of year 1 keeps `dueYearIndex: 1` and is
  paid by `market-system.ts#settleDueProcessing` on the absolute due day.
- Processor slot/usage keys embed the year and day, so a new year starts with no booked slot -
  which is correct only if the key is the delivery day (see FL-02: it is the booking day).

## Gap

- **FL-09**: `advanceDisposalCompounding` reads death movements from `state.livestock`; auction,
  `send_to_processing`, `processor_delivery` and `process_livestock` splice the herd row when the
  last head leaves, taking its death movements with it. The compounding fine and the outbreak risk
  therefore do not survive the herd. `sellLivestock` keeps a zero-head row, so the same liability
  survives that outlet - the persistence is outlet-dependent.
- A new purchase of the same species joins an existing zero-head herd row (`buyLivestock`,
  `existingIndex`), so disease/quarantine/withdrawal history is inherited rather than reset. That
  is fail-closed and correct for biosecurity, but it means a "new batch" can be born quarantined.
