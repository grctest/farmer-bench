# 05 — Booking, lead time and capacity

## Scope

Verify `requestConsultation` creates one trackable consultation,
`advanceConsultationNight` counts down to ready, duplicate requests or
idempotency keys cannot double-book or double-bill, and the day arithmetic is
integer and IDs are unique.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| One record per accepted request | yes; `withConsultations(state, [...retained, record])` | source-verified | `src/farmbench/engine/consultation.ts:541-556` |
| Trackable ID | `CONSULT-${yearIndex}-${day}-${suffix}`, collision loop over retained ids | source-verified | `src/farmbench/engine/consultation.ts:522-533` |
| Unique IDs invariant | `assertConsultationState` checks `new Set(ids).size === requests.length` | source-verified | `src/farmbench/engine/state/invariants-extra.ts:1792-1796` |
| Countdown to ready | `advanceConsultationNight` resolves only when `now >= arrival`; once resolved, later calls skip (`request.suggestion !== undefined`) | source-verified | `src/farmbench/engine/consultation.ts:639-648` |
| Idempotency key dedupe | any retained record with the same `requestKey` → `DUPLICATE_CONSULT` before debit | source-verified | `src/farmbench/engine/consultation.ts:443-454` |
| Same-brief dedupe | same specialist+topic+brief requested within 90 days → `DUPLICATE_CONSULT` | source-verified | `src/farmbench/engine/consultation.ts:455-475` |
| Annual per-specialist cap | 6 requests per `requestedYearIndex` per specialist; the 7th → `RECORD_CAP_EXCEEDED` | source-verified | `src/farmbench/engine/consultation.ts:476-491`, `:109` |
| Global annual cap | 24 requests per crop year → `RECORD_CAP_EXCEEDED` | source-verified | `src/farmbench/engine/consultation.ts:476-480`, `:103` |
| Lifetime retention | total retained ≤ 24; `pruneResolvedForRetention` retires only resolved, low-priority records | source-verified | `src/farmbench/engine/consultation.ts:329-373`, `:541-547` |
| Integer arithmetic | `addInfoDays` rejects non-integers and negatives and uses `yearIndex*365 + day - 1 + days` | source-verified | `src/farmbench/engine/info-state.ts:325-334` |
| Reply not re-resolved | `request.suggestion !== undefined` short-circuits | source-verified | `src/farmbench/engine/consultation.ts:640-643` |
| No double-bill on retry with key | second call returns before `postLedgerEntry`; state reference is the input state | source-verified | `src/farmbench/engine/consultation.ts:443-454` |
| Duplicate different brief allowed | a *different* brief is a distinct job and may be booked (charges again) | source-verified | `src/farmbench/engine/consultation.ts:455-475` |

## Complete trace

- **Exposed:** `consult_union_rep` schema admits `brief` or `question`, plus
  optional `requestKey`/`key`/`letterId`. `manage_consultation request` admits
  `specialistId`, `topic`, `brief`, `requestKey`.
- **Reachable:** M/A/E; cash ≥ 5,000; < 6 union requests this year; < 24 total
  this year.
- **Executed:** validation order: specialist → topic → topic scope → brief
  length → requestKey duplicate → 90-day duplicate → annual caps → fee →
  cash → horizon → retention → record → ledger.
- **Effective:** record persisted with `arrivalYearIndex/Day`, expiry and
  `briefQuality`; the Night pass resolves it once.
- **Observable:** pending alert shows `used/max`, `perSpecialist/maxPerSpecialist`,
  `lifetimeUsed`, `arrivalDay`.
- **Settled:** a single balanced posting of 5,000c per accepted request.

## Residual risks (all low)

- `requestKey` dedupe is global (not year-scoped) but correct while the record
  is retained.
- `pruneResolvedForRetention` can evict a stale union record under 24-record
  pressure, silently clearing the payroll block (see 13).
- A re-worded brief can re-roll the draw within the same day; this is an
  intended distinct-request path but means the agent can re-roll by rewording.

## Verdict

**Fully functional** (source-verified; not runtime-probed).

## Findings

- None new at this stage. (URN-09 relates to discovery only.)
