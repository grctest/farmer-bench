# Stage 9 - Settlement and ledger/NAV

**Stage verdict: Fully functional.** The 15,000c fee is posted exactly once,
the reply posts nothing, downstream treatment costs post once through their own
paths, and the expense reaches NAV through the cash balance. Records and
expiry survive ticks and the year boundary (bounded by the 24-record
retention cap).

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| `postLedgerEntry` debits `professional_fees` 15,000 exactly once | `consultation.ts` 523-539, one posting per successful request; no once-key is needed because the request is appended in the same state replacement | SV | Pass |
| No charge when the reply arrives | `advanceConsultationNight` 593-788 has no ledger call | SV | Pass |
| Treatment triggered by advice posts its own costs once | spray work-order completion posts fuel/chemical/crop-protection through keyed completion (`crop-operations.ts#applySprayWorkOrder`; order-id keyed per `crop-operations.md` line 102) | SV | Pass |
| `scoreFarmRun` counts them in NAV | `navBreakdown` cash = `state.finance.cashCents` (`scoring.ts` 839); `scoreFarmRun` 1291 folds holding and forced bases | SV | Pass |
| Cash stays ledger-consistent | `requestConsultation` writes `cashCents = accountBalanceCents(ledger,'cash')` (545); invariant checks equality (`invariants.ts` 247-251) | SV | Pass |
| Record/reply/expense survive the next tick | record is in `extendedSystems`; expiry is absolute-day (`consultationIsFresh` 1207-1224) | SV | Pass |
| ...and the year boundary | expiry uses `yearIndex*365+day`; the annual budget keys on `requestedYearIndex`; records persist across years until retention prunes them | SV | Pass |
| Retention bound | at most 24 records (`assertConsultationState` 1568); pruning 327-364 can retire old resolved advice | SV | Pass (bounded) |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation action=request` | SV |
| Exact schema | request alternatives 120-160 (no money arguments) | SV |
| Registration/availability | M/A/E | SV |
| Handler | 174-210 | SV |
| Engine mutation | ledger 523-539; finance 540-547 | SV |
| Scheduler/Night caller | reply at `finance-system.ts` 184 (no settlement) | SV |
| Persisted state | `LedgerState`, `finance.cashCents`, `ConsultationRecord` | SV |
| Observation/alert | postings appear in the day's postings; alert carries `costCents` | SV |
| Ledger/NAV settlement | `professional_fees` expense 15,000c; cash -15,000c; NAV -15,000c holding basis | SV |

## Detail

`professional_fees` is an expense account, so it is not itself a NAV bucket:
NAV falls because cash falls. A cancellation before arrival credits
`professional_fees` and debits cash, restoring both. A cancellation at/after
arrival moves the amount to `losses` with no cash leg - NAV is unchanged by
that posting, but the cash was already spent. No path posts the fee twice:
there is no once-key but also no second writer; the record is the only trigger
and it is appended atomically with the posting.

## Findings touching this stage

- None.

## Not re-probed

No ledger was posted. Balance and NAV statements are read from source.
