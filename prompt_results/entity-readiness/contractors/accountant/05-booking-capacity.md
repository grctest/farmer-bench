# Stage 5 — Booking, lead time and capacity

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 5.1 | A successful request creates exactly one `ConsultationRecord` with a stable id, fee, request/arrival days and expiry | source-verified | `consultation.ts#requestConsultation` (507–522) |
| 5.2 | Ids are `CONSULT-<year>-<day>-<n>` where `n` starts at `retained.length` and increments only while an id is used | source-verified | `#requestConsultation` (503–506) |
| 5.3 | `requestKey` duplicates are refused before any charge | source-verified | `#requestConsultation` (417–427) |
| 5.4 | An identical specialist+topic+brief within 90 days is refused as `DUPLICATE_CONSULT` | source-verified | `#requestConsultation` (428–448); `DUPLICATE_BRIEF_WINDOW_DAYS` (109) |
| 5.5 | The annual budget is 24 requests and 6 per specialist; the seventh accountant request is refused without a charge | source-verified | `#requestConsultation` (449–462); `MAX_CONSULTATIONS` (97); `MAX_CONSULTS_PER_SPECIALIST` (103) |
| 5.6 | `advanceConsultationNight` is the only countdown/resolution caller, and it resolves when `now >= arrival` | source-verified | `#advanceConsultationNight` (600–611); `finance-system.ts` line 184 |
| 5.7 | Resolution happens at the Night whose date equals the arrival day; from a request on day D the resolving Night is the 6th Night (nights D…D+5), and the reply is first actable on D+6 | source-verified | `#advanceConsultationNight` (607–611); `clock.ts#PHASES` (line 4); `phase-advance.ts#advanceInteractivePhase` (229–271) |
| 5.8 | The reply cannot resolve before the arrival day | source-verified | `#advanceConsultationNight` (606–611) |
| 5.9 | Ids are unique inside the retained state but can be reused after a cancel or retention prune because the suffix is not monotonic | source-verified | `#requestConsultation` (503–506); `#cancelConsultation` (1579–1583); `#pruneResolvedForRetention` (327–364); `assertConsultationState` uniqueness (1571–1574) |
| 5.10 | There is no specialist queue or machine/labour capacity: the per-specialist annual cap is the only capacity limit | source-verified | `SPECIALISTS` (36–85); no capacity reference in `consultation.ts`/`registry/consultation.ts` |
| 5.11 | Dispatcher idempotency caches identical calls by call id/round, and the engine duplicate guards catch a repeated brief; there is no double-bill of the same engagement | source-verified | `dispatcher.ts#idempotencyKey` (921–940), `#invokeToolInternal` (1039–1043); 5.3–5.4 |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=request` (requestKey/key optional) and `action=status` (per-request readout with arrival day, budget used/max, per-specialist used/max, lifetime used).
- **Registration and availability predicate.** `observe` / `M/A/E`; no capacity predicate.
- **Handler.** `registry/consultation.ts` (174–210).
- **Engine mutation.** `requestConsultation` appends the record after `pruneResolvedForRetention`; the fee posts in the same result.
- **Scheduler/Night caller.** `finance-system.ts` line 184.
- **Persisted state and invariants.** `MAX_CONSULTATIONS` retained (cap also enforced by `assertConsultationState` 1568–1570 and per-specialist 1641–1647); unique ids (1571–1574).
- **Observation/alert.** Pending/ready cards; `CONSULT_REPLY_READY` notice.
- **Ledger/NAV settlement.** Stage 10.
- **Exact source symbols.** `requestConsultation`, `pruneResolvedForRetention`, `advanceConsultationNight`, `consultationsForYear`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Executed: pass for the single engagement.** One trackable record, one Night caller, no sooner-than-arrival resolution, no double billing of the same brief.
- **Observable: partial.** The arrival day is published but the first actable day is not (ACC-M3).
- **Durable: partial.** Id reuse after pruning/cancel is a latent artifact-integrity issue (ACC-L3).

## Night arithmetic (explicit)

Request day D (any phase M/A/E) → `arrival = D + 5` → the Night with `completedClock.day = D + 5` resolves it → the first interactive phase that can read the reply is morning D + 6. Counting the Night at the end of the request day as night 1, resolution is on the **6th** Night, not the 5th.

## Findings

- [ACC-M3](findings-and-fixes.md#acc-m3) (reply day vs actable day / "5th night").
- [ACC-L3](findings-and-fixes.md#acc-l3) (id reuse).
- [ACC-M6](findings-and-fixes.md#acc-m6) (duplicate reason dropped from the tool response).
