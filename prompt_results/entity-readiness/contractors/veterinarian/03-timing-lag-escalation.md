# Stage 3 – Best and worst time to hire: lag windows and escalation

Audit parameters: seed `farmbench-audit-vet-01` · ruleset `realism_v1` · opening scenario `default home-place farm` (layer herd `H-001`) · horizon 365 days. Source-only: no runtime probe was run; runtime behaviour is **not re-probed**.

## What the stage requires

Best time is at the first health decline, quarantine event or before a planned procedure when the 2-day lag can be absorbed. Too early means consulting a healthy herd that `call_vet` refuses and a wasted fee; too late means the disease is entrenched and the two-day reply arrives after the loss. The lag must be enforced by `advanceConsultationNight`, and the agent must be able to see herd trajectory and the next decision point before committing.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Result |
|---|---|---|---|---|
| 3.1 | Lag is 2 days for the vet | source-verified | `consultation.ts#SPECIALISTS.vet.lagDays` l.40 | Pass |
| 3.2 | The reply day is `addInfoDays(requestDate, lagDays)` | source-verified | `consultation.ts` l.478-481 | Pass |
| 3.3 | A reply cannot resolve before its arrival day | source-verified | `consultation.ts#advanceConsultationNight` l.605-611 (`now < arrival` returns the request unchanged) | Pass |
| 3.4 | Resolution runs on the Night pass | source-verified | `src/farmbench/engine/finance-system.ts` l.184 (inside the night-only composer) | Pass |
| 3.5 | Booked day D ⇒ resolved on the Night of day D+2 ⇒ readable from day D+3 | source-derived arithmetic | arrival l.478-481 + Night resolver l.593-611 + four-phase clock (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`) | Not runtime-probed; source arithmetic |
| 3.6 | A booking whose reply would cross the year boundary is refused | source-verified | `consultation.ts` l.482-494 (returns `VALIDATION_ERROR`, generic) | Boundary cliff (VET-119) |
| 3.7 | Last booking day that can be read and acted on in a 365-day run | source-derived arithmetic | book day 362 → arrival 364 → resolved Night 364 → actionable day 365 | Derived; last 3 days of the season are effectively dead for vet consults |
| 3.8 | The agent can see herd trajectory before committing | source-verified | `get_herd_status` / observation herd detail exposes current health, disease, care reasons, withdrawal (`observe-views.ts` l.4762-4818, herd detail); no herd-health forecast exists | Partial – current state yes, trajectory no |
| 3.9 | Disease escalates while the reply is in flight | source-verified | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` l.210-271 (prevalence growth, mortality share applied by the livestock Night tick) | Pass – the 2-day wait has a real cost |
| 3.10 | The reply's content depends on when it was booked (early vs late) | source-verified | `consultation.ts` l.613-641 – the draw reads only seed, stream, `clock.day` of resolution, request id, accuracy and briefQuality; no herd input | **Fail** – timing cannot improve the advice; only the hint's arrival time changes (VET-101) |
| 3.11 | `call_vet` refuses an opening healthy herd | source-verified | `call-vet.ts` l.38-44; opening `H-001` health 100 (`src/farmbench/engine/scenario.ts#LIVESTOCK` l.223-237) | Pass – a consult on day 1 is a wasted 25,000¢ |
| 3.12 | The pending alert exposes the reply day | source-verified | `consultation.ts#consultationAlerts` l.1432-1479 (`deadlineDay: arrivalDay`, message carries reply day) | Pass |

**Loop dimensions** – Tool/schema: `manage_consultation action=request|status`. Registration/availability: `registry.ts` l.149; `M/A/E`, no state gate. Handler: `requestConsultation` (`consultation.ts` l.367). Engine mutation: `arrivalYearIndex/Day` from `addInfoDays` (l.478-481); no herd write. Scheduler/Night: `advanceConsultationNight` in the Night finance composer (`finance-system.ts` l.184), arrival guard l.605-611. Persisted state/invariants: arrival fields validated at `invariants-extra.ts` l.1599-1609. Observation/alert: pending alert with reply day (`consultationAlerts` l.1463-1480); herd trajectory only as current state (`observe-views.ts` l.4762-4818). Ledger/NAV: fee at booking (l.523-539), nothing at reply. Source symbol: `advanceConsultationNight`. Evidence class: source-verified arithmetic; no runtime probe.

## Full trace

Book: `requestConsultation` stamps `requestedYearIndex/Day` and `arrivalYearIndex/Day` (l.513-516). The record is inert until Night: `advanceConsultationNight` maps every request and resolves only when `now >= arrival` (l.605-611). The `consult` draw is `uniform(seed, 'consult.reliability', clock.day, "reply:<id>", 0)` (l.614-620), so the reply's *quality* is fixed by seed, request id and resolution day – never by the herd or by how early the consult was booked. Observation publishes a pending alert with the arrival day (l.1463-1480). The disease system meanwhile advances the herd every Night, so waiting two days can only lose health, head or sale access.

## Persona reading

With the opening 60-head layer flock at 100 health, the *best* time to hire the vet does not exist in the current model: the consultation cannot observe the flock, and the only actionable output (`call_vet`) is cheaper to choose directly. If a vet-advice gate existed, the best window would be the first Night after health falls below 100 or a disease appears, so the reply lands before the outbreak peaks; the worst windows are day 1 (healthy herd, `call_vet` refuses) and an active outbreak (two days of progression for advice that is independent of the outbreak). Booking after day 362 cannot be acted on before the season ends.

## Verdict

**Partial.** The lag is genuinely enforced and the Night escalation is real, but the 2-day delay buys no state-dependent information, and the season-end window silently removes the last usable days.
