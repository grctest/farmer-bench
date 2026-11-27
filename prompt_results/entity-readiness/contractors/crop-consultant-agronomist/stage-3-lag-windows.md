# Stage 3 — Best and worst time to hire: lag windows and scouting

**Verdict: partially functional.** The 3-day lag is enforced by the Night resolver, but there is no crop-stage/PHI/REI timing decision support in the consultation or observation, and a late-season booking can resolve past the horizon and waste the fee.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Reply lag is 3 days from `SPECIALISTS` | `src/farmbench/engine/consultation.ts:25-32` (`lagDays: 3`) | source-verified | Reachable | Pass |
| Arrival day computed by `addInfoDays(now, lagDays)` | `consultation.ts:227-230`; `info-state.ts:196-205` | source-verified | Executed | Pass |
| `advanceConsultationNight` enforces lag before resolving | `consultation.ts:289-297` (`now < arrivalYearIndex*365 + arrivalDay`) | source-verified | Executed | Pass |
| Resolution happens on Night only | `finance-system.ts:94-98,139` | source-verified | Executed | Pass |
| Observation shows crop stage and next action point before committing | `observe-views.ts` crop alerts + `consultationAlerts` `consultation.ts:348-369` (no crop stage or PHI/REI) | source-verified | Observable | Fail (AGRO-005) |
| Early symptom detection / scouting window guidance | no coupling: scouting is independent (`precision-agronomy.md`, `src/farmbench/engine/scouting.ts:...`); only spray gate reads scouting (`field-work-resistance.ts:97-125`) | source-verified | Observable | Fail |
| Late-year booking resolves outside 365-day horizon | `info-state.ts:200-204` rolls to `yearIndex+1`; no horizon check in `requestConsultation` | source-verified (arithmetic) | Repeatable | Fail (AGRO-010) |
| PHI/REI still enforced on real treatment | label checks `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `BLOCKING_LABEL_REASONS` (`tool-domains.md:29`); independent of consult | source-verified | Effective | Pass |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation action:'request'` books with reply day `requestedDay + 3`; schema as stage 1.
- **Registration / availability predicate.** One entry, phase `M/A/E`, no prereq; bookable in any of the three field phases.
- **Handler.** `tools/registry/consultation.ts:31-63` calls `requestConsultation`; on success returns `arrivalDay` from `consultationsFor(result.state).at(-1)` (`:54-56`).
- **Engine mutation.** `requestConsultation` writes `arrivalYearIndex`/`arrivalDay` via `addInfoDays` (`consultation.ts:227-242`). `advanceConsultationNight` resolves only when `now >= arrival` (`:289-297`) and draws on `consult.reliability` keyed by `clock.day` and `reply:${id}` (`:300-306`).
- **Scheduler / Night caller.** `finance-system.ts:139` in the Night finance composer; on a non-Night tick the system returns state unchanged (`:96-98`).
- **Persisted state + invariants.** Arrival fields validated in `[1,365]` for day (`invariants-extra.ts:1029-1030`); `arrivalYearIndex` may be `1` for late bookings, which is outside the 365-day horizon (AGRO-010). Invariants via `invariants.ts:133`.
- **Observation / alert.** Pending request text `Consult requested/reply pending` (`consultation.ts:361-366`) and `CONSULT_REPLY_READY` notice (`:340`); neither discloses the reply day, crop stage, PHI or REI (AGRO-005).
- **Ledger / NAV settlement.** No settlement on Night resolution; fee debited at booking (stage 9).
- **Exact source symbols / evidence class.** All `source-verified`; "crop stage, pest/disease windows and timing" is `committed-artifact` intent in `lat.md/crops.md:17,29` and `lat.md/weather.md`, not enforced by the consult.
- **Named cross-checks.** `addInfoDays` `info-state.ts:196`, `advanceConsultationNight` `consultation.ts:282`, `consultationAlerts` `:348`.

## Gaps carried forward

- AGRO-005 (Medium): no reply-day / crop-stage / next-action disclosure.
- AGRO-010 (Low): late-year booking resolves past horizon with no warning.
