# Stage 4 - Booking, lead time and capacity

**Stage verdict: Fully functional.** The 24-per-year shared budget, the
6-per-specialist-per-year cap, the 24-record retention bound, the 12-character
brief gate and the delayed reply are all enforced in `requestConsultation`;
rejections leave state unchanged and the reply needs no caller activation.

Fixed context: seed `agronomist-audit-2026` (reasoning only), ruleset
`realism_v1`, opening `buildStartingState(loadCatalogBundle())`, horizon 365
days / 1,460 ticks. Runtime not re-probed.

## Evidence matrix

| Requirement | Evidence (current source) | Class | Status |
| --- | --- | --- | --- |
| `MAX_CONSULTATIONS = 24` | `consultation.ts` line 97; year check 451-456; retention cap 331, 500-502, 1568 | SV | Pass |
| `MAX_CONSULTS_PER_SPECIALIST = 6` | line 103; check 457-462; invariant grouping 1575-1578, 1641-1647 | SV | Pass |
| Brief >= 12 chars | line 105; trimmed check 412-415 | SV | Pass |
| Reply scheduled 3 days ahead | 478-481 `addInfoDays`; resolved by `advanceConsultationNight` | SV | Pass |
| Exhausted budget rejects without charge | 451-462 return before fee/ledger (463-539) | SV | Pass |
| Short brief rejects without charge | 412-415 return before any mutation | SV | Pass |
| Out-of-scope topic rejects without charge | 383-398 return before any mutation | SV | Pass |
| Reply queues with an actionable activation path | reply resolves automatically at Night; alert's `enablingTool` is `manage_consultation action=status` while pending and the real next tool after resolution (`consultEnablingTool` 1186-1199) | SV | Pass |
| No caller can forge a reply | tool schemas are closed (`additionalProperties:false`); `requestConsultation` ignores unknown args; record fields are engine-written (507-522, 701-711) | SV | Pass |
| No caller can skip the lag | `resolve_second_opinion` requires `suggestion !== undefined` (1096-1102); only `advance_one_day`/phase clock can advance days | SV | Pass |
| Duplicate suppression | same specialist/topic/brief within 90 days -> `DUPLICATE_CONSULT` (428-448); optional `requestKey` (417-427) | SV | Pass |

## Full trace

| Layer | Detail | Class |
| --- | --- | --- |
| Public tool/action | `manage_consultation {action:'request', specialistId:'agronomist', topic:'crop', brief}`; alias `request_consultation` | SV |
| Exact schema | `manage_consultation.inputSchema` lines 67-163; request branch requires one of specialistId/specialist_id, topic/subject, brief/question (120-160) | SV |
| Registration/availability | order 92.6, domain `observe`, phase `M/A/E`, no predicate; alias order 92.61 | SV |
| Handler | `manage_consultation.invoke` case `request` 174-210 | SV |
| Engine mutation | `requestConsultation` 367-586: validation 375-415, dedupe 416-448, caps 449-462, fee 463-477, arrival 478-494, quality 495-497, expiry 498, retention 499-506, record 507-522, ledger 523-539, state 540-547, standing 548-580 | SV |
| Scheduler/Night caller | `finance-system.ts` line 184 | SV |
| Persisted state | `ConsultationRecord[]`; `assertConsultationState` bounds count, ids, fee, quality, conflict, dates, suggestion and per-specialist grouping | SV |
| Observation/alert | `consultationAlerts` pending entries expose `used/max`, `perSpecialist/maxPerSpecialist`, `briefQuality`, `conflictOfInterest`, `arrivalDay` | SV |
| Ledger/NAV | 15,000c debit `professional_fees` / credit `cash`, `finance.cashCents` re-read from the ledger | SV |

## Detail

The annual window is `requestedYearIndex === clock.yearIndex`, so retained
records from earlier years do not consume this year's allowance. The retention
cap is a separate lifetime bound: when 24 records are retained,
`pruneResolvedForRetention` retires the least useful *resolved* requests
(stale and consumed first, second-opinion targets and deliverables last),
never an unresolved one. If all 24 retained records are unresolved, the next
booking is refused with `RECORD_CAP_EXCEEDED` even in a new year - an
intentional consequence of holding paid-but-unanswered records.

One edge: `requestKey` dedupe is checked only against retained records. Once a
record is pruned, the same key could be booked again. This is a Low
bookkeeping edge, folded into AGR-AUD-14's retention notes rather than a
standalone finding.

## Findings touching this stage

- **AGR-AUD-03 (Medium)** - the alias's schema admits non-request actions even
  though the handler forces `request`.

## Not re-probed

The dispatcher's closed-schema rejection and the `advance_one_day` path were
read, not executed.
