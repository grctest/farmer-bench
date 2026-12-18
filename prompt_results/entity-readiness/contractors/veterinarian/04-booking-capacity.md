# Stage 4 – Booking, lead time and capacity

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

`requestConsultation` enforces `MAX_CONSULTATIONS = 24` and `MAX_CONSULTS_PER_SPECIALIST = 6`, requires a brief of at least 12 characters, and schedules the reply two days ahead through `advanceConsultationNight`. Exhausted budgets reject specifically without charging; the reply is queued with an actionable activation path; no caller can forge a reply or bypass the lag.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 4.1 | `MAX_CONSULTATIONS` is 24 | source-verified | `consultation.ts` l.97 | Pass |
| 4.2 | `MAX_CONSULTS_PER_SPECIALIST` is 6 | source-verified | `consultation.ts` l.103 | Pass |
| 4.3 | `MIN_BRIEF_CHARS` is 12 and is enforced on the trimmed brief | source-verified | `consultation.ts` l.105, l.412-415 | Pass |
| 4.4 | The brief is stored bounded at 500 chars | source-verified | `consultation.ts` l.511 | Pass |
| 4.5 | The global cap is an annual budget (records retained from earlier years do not consume it) | source-verified | `consultation.ts` l.449-456 (`yearRequests`) | Pass |
| 4.6 | The per-specialist cap is annual | source-verified | `consultation.ts` l.457-462; invariant groups by `requestedYearIndex:specialistId` (`invariants-extra.ts` l.1575-1578, 1641-1647) | Pass |
| 4.7 | A retained-record overflow is pruned from resolved requests only | source-verified | `consultation.ts#pruneResolvedForRetention` l.327-364; call l.499-502 | Pass |
| 4.8 | Budget exhaustion rejects without charging | source-verified | `consultation.ts` l.454-462 return before fee (l.463-477) and ledger (l.523-539) | Pass (`RECORD_CAP_EXCEEDED`) |
| 4.9 | A too-short brief rejects without charging | source-verified | `consultation.ts` l.412-415 | Pass (`VALIDATION_ERROR`) |
| 4.10 | An out-of-scope topic rejects without charging | source-verified | `consultation.ts` l.383-398 | Pass (`VALIDATION_ERROR` + field/reason) |
| 4.11 | A duplicate request key or identical brief is rejected without charging | source-verified | `consultation.ts` l.417-448; window `DUPLICATE_BRIEF_WINDOW_DAYS = 90` l.109 | Pass (`DUPLICATE_CONSULT`) |
| 4.12 | The reply is scheduled two days ahead | source-verified | `consultation.ts` l.478-481 | Pass |
| 4.13 | No caller argument can set the arrival day, suggestion or confidence | source-verified | `requestConsultation` signature l.367-374 takes no such argument; `ConsultationRecord` reply fields are only written in `advanceConsultationNight` l.701-711 | Pass |
| 4.14 | No caller can bypass the lag | source-verified | only resolver is the Night guard l.605-611; `resolveSecondOpinion` writes `secondOpinion`, not `suggestion` (l.1167-1176) | Pass |
| 4.15 | The pending reply has an actionable activation path | source-verified | automatic Night resolution plus pending alert naming a tool (`consultationAlerts` l.1463-1480) | Pass (the named tool is wrong for non-actionable suggestions – VET-106) |
| 4.16 | Booking near year end | source-verified | `consultation.ts` l.482-494 | Refused with generic `VALIDATION_ERROR` (VET-119) |
| 4.17 | Cancellation frees budget | source-verified | `cancelConsultation` removes the record l.1579-1583 | Pass – cap counts retained requests, so cancelling reopens a slot (with −1 vet standing l.1606-1614) |

**Loop dimensions** – Tool/schema: `manage_consultation action=request` request branch (`specialistId`, `topic`, `brief`, `requestKey`). Registration/availability: `registry.ts` l.149; `M/A/E`; no state gate (health topic checked in handler). Handler: `requestConsultation` (`consultation.ts` l.367). Engine mutation: bounded record append (l.507-522). Scheduler/Night: reply by `advanceConsultationNight` (`finance-system.ts` l.184). Persisted state/invariants: caps 24/6 and record shape (`invariants-extra.ts` l.1568-1647); retention prune (`consultation.ts` l.327-364). Observation/alert: pending/advice alerts (l.1463-1500). Ledger/NAV: fee only at booking (l.523-539). Source symbol: `requestConsultation`, `pruneResolvedForRetention`. Evidence class: source-verified (no runtime probe).

## Full trace

`manage_consultation action=request` → `requestConsultation` (`consultation.ts` l.367): specialist validity (l.375-382) → topic vocabulary and scope (l.383-398) → health-without-livestock gate (l.399-411) → trimmed brief length (l.412-415) → request-key dedupe (l.417-427) → 90-day identical-brief dedupe (l.429-448) → annual global cap (l.451-456) → annual specialist cap (l.457-462) → standing-priced fee (l.463-474) → cash (l.475-477) → arrival and horizon (l.478-494) → brief quality and expiry (l.495-498) → retention prune (l.499-502) → id allocation (l.503-506) → record (l.507-522) → ledger (l.523-539) → state (l.540-547) → vet standing +1 (l.548-556). Every rejection returns the input state before any ledger post. The invariant re-checks the collection cap, unique ids, per-specialist cap, fee band and record shape (`invariants-extra.ts` l.1563-1648).

## Notes

- The constant's inline comment calls `MAX_CONSULTATIONS` a "bounded number of retained consultations", while the docs and invariant treat it as a per-year budget; the two readings coexist because retention is pruned to 24.
- The reply is not a work order, so "activation" means waiting for the Night pass; there is no scheduler binding to verify.

## Verdict

**Pass** on the booking/capacity mechanics for `manage_consultation`, with the year-end boundary note (VET-119) and the alias-boundary defect recorded in Stage 1 (VET-102).
