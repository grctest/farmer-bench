# Gate 5 - Persistent

**Verdict: Pass.** Health, weight, disease, quarantine, withdrawal, pen state, test results and removal history carry across tick, phase and year boundaries; no livestock rollover reset exists.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Any consequence-producing action, then `end_phase`/`end_day` across day 365 |
| Registration/availability predicate | `advancePhase` (`src/farmbench/engine/clock.ts:107-137`) |
| Handler | No rollover handler touches livestock |
| Engine mutation | Only per-tick decrements (`disease.daysRemaining`, severity decay) |
| Scheduler/Night caller | Tick each phase; rollover in the morning phase |
| Persisted state | `healthPct`, `avgWeightKg`, `conditionScore`, `disease`, `quarantineUntilDay`, `treatments` (absolute ticks), `vaccinations` (expiry), `predation.beddingConditionPct`, `manureKg`, `movements`, `feedLot`, `processorSlotLedger` |
| Observation/alert | Withdrawal, standstill, welfare, reserve alerts after rollover |
| Recovery action | Treatment, vet, muck-out, disposal |
| Buyer/disposal gate | Absolute tick/day clocks; a new year does not clear them |
| Ledger/NAV settlement | Ledger and once-keys persist; NAV recomputes from carried state |
| Exact source symbol | `advancePhase` (`clock.ts:107`), `advanceHerdDisease` (`livestock-disease.ts:210-271`) |
| Evidence class | source-verified |

## Year-boundary assertions

- `advancePhase` changes only the clock; nothing iterates livestock to reset health, weight, condition, disease, quarantine, withdrawal, pen condition, manure load, treatment records, lot provenance or removal history (source-verified).
- Disease survives because `daysRemaining` decrements by one per Night and the record persists until zero (`livestock-disease.ts:212,256-271`).
- Withdrawal and quarantine use absolute ticks/ordinals (`livestock-health.ts#withdrawalTicksRemaining`, `livestock-sale-gate.ts:546-558`).
- A new batch cannot inherit a clean slate: buying into the same species reuses the existing herd id (`registry-livestock-sales.ts:2114-2233`) and a replacement herd id migrates outstanding stamps (`migrateRetiredHerdStamps`, `:1779-1851`; `livestock-movements.ts#migrateHerdHealthStamps:745-790`).
- `processorSlotLedger` keys include the year and day (`processorSlotLedgerKey`), so old bookings stay in history but do not consume the new year's capacity.
- Lot provenance (`origin`, `sourceHerdId`, `headAlreadyRemoved`) stays on inventory lots across rollover.
