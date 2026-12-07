# Stage 5 - Vet interplay

Do `call_vet`, `pregnancy_check`, `assist_birth` and `treat` share withdrawal and ledger truth with routine work?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All four actions are in `HUSBANDRY_ACTION_HANDLERS` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1569-1575`). |
| Reachable | Pass | Herd-scoped actions with cash checks. |
| Executed | Pass | Handlers post fees with `postLedgerEntry` and derive cash from `accountBalanceCents` (`registry-livestock-husbandry.ts:715-735` for pregnancy check; `850-902` for assist birth; treat at `969`). |
| Effective | Pass | Routine complications and vet actions both write `treatments`, which the shared sale gate reads through `withdrawalTicksRemaining`. |
| Observable/recoverable | Pass | Withdrawal blocks are surfaced by the herd status/sale gate. |
| Settled/durable | Pass | Cash derived from the freshly posted ledger, so the next tick's cash/ledger invariant holds (also documented at `lat.md/livestock-systems.md:123`). |
| Repeatable | Pass | Each action posts once per call. |

## Trace

- Public tool/action: `manage_livestock` `action=call_vet|pregnancy_check|assist_birth|treat`.
- Registration/availability: same handler table.
- Handler: `pregnancyCheckLivestock`, `assistBirthLivestock`, `treatLivestock`, vet call.
- Engine mutation: ledger, cash, treatments/withdrawal, herd health/breeding.
- Scheduler/Night caller: withdrawal decrements on the clock.
- Persisted state/invariants: `treatments`, `finance.cashCents`, ledger balance.
- Observation/alert: sale gate `WITHDRAWAL_ACTIVE`.
- Ledger/NAV: `veterinary`/`cash` balanced entry.
- Source symbols: `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`.
- Evidence class: source-verified.

## Notes

Routine complications call the same `recordTreatment` with a 14-day (56-tick) withdrawal (`src/farmbench/engine/routine-husbandry.ts:277-287`), so they are not a private withdrawal path.
