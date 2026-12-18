# Stage 7 - Cancellation, penalties and failure modes

**Stage verdict: Fully functional.** Every rejection path returns unchanged
state without a charge; cancellation refunds before arrival and forfeits from
the arrival day; there is no early reply, no cash mint and no reachable harness
crash through the agronomist tools.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| Out-of-scope topic rejects with no charge | `consultation.ts` 383-398 return before fee | SV | Pass |
| Budget exhaustion rejects with no charge | 451-462 | SV | Pass |
| Short brief rejects with no charge | 412-415 | SV | Pass |
| No agronomist path mints cash | booking -15,000c; cancel before arrival refunds exactly `costCents` (1546-1578); cancel after arrival posts `losses`/`professional_fees` with no cash leg (1565-1576) | SV | Pass |
| No agronomist path crashes the harness | `requestConsultation` validates the specialist before indexing `SPECIALISTS` (375-382); record fields are bounded by invariants; `addInfoDays` only sees non-negative lag | SV | Pass (normal tool paths) |
| Low confidence drives `seek_second_opinion` | 638-641 | SV | Pass |
| Declared conflict drives `seek_second_opinion` for self-serving actions | 694-700 for `treat`/`change_plan` | SV | Pass |
| Failed/cancelled consult recoverable | cancel removes the record and posts refund/forfeiture; a new request is possible (duplicate window 90 days may require a different brief) | SV | Pass |
| No early reply | `advanceConsultationNight` requires `now >= arrival` (605-611); `resolve_second_opinion` requires a resolved suggestion (1096-1102) | SV | Pass |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation action=cancel {id}` (295-315) | SV |
| Exact schema | `id`/`requestId` alternatives (line 79-80) | SV |
| Registration/availability | M/A/E on `manage_consultation` | SV |
| Handler | `cancel` case 295-315 -> `cancelConsultation` | SV |
| Engine mutation | `cancelConsultation` 1529-1645: record removed, refund or forfeiture posting, `CONSULTATION_CANCELLED` notice 1593-1603, standing reversal 1605-1639 | SV |
| Scheduler/Night caller | none needed; arrival comes from the Night pass | SV |
| Persisted state | removed record; ledger posting; notice | SV |
| Observation/alert | pending alert disappears; notice names the outcome | SV |
| Ledger/NAV | refund credits cash back; forfeiture moves the expense to `losses` with no cash change | SV |

## Detail

The refund boundary is the *arrival day*, not the reply: a cancel on the
morning of the arrival day is refused a refund even though the Night pass has
not produced the reply yet (`arrived = now >= arrival`, 1541-1543). This is
consistent with the doc comment ("once the reply is due the fee is
forfeited") but it is a sharp economic cliff the agent should be told about;
the cancel result reports `refundCents: 0` and the notice says the fee is
forfeited.

A failed consult does not exist as a state: the Night either leaves it pending
or resolves it. The only "failure" is the capped/refused request, which never
charges.

## Findings touching this stage

- None critical. The arrival-day forfeiture cliff is noted here and informs
  AGR-AUD-05 (timing disclosure), not a separate finding.

## Not re-probed

No cancellation was executed.
