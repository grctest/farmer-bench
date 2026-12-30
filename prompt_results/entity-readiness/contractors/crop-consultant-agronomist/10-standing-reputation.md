# Stage 10 — Standing and reputation consequences

**Stage verdict:** Functional with caveats (source-verified; not runtime-probed).

Agronomist standing is persisted on `state.reputation` under two keys —
`COUNTERPARTY.agronomist` and `COUNTERPARTY.cropConsultant` — and moves on
booking (+1), settlement (+1 for a confident reply, -1 for
`seek_second_opinion`) and cancellation (-1), mirroring the write-side. Only
`COUNTERPARTY.agronomist` is read (by `cropConsultantStanding`), and the
published price/terms multipliers are never applied (AGRO-03). The conflict flag
is durable and never caller-supplied. The `consult.reliability` stream drives
confidence/suggestion deterministically.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler / mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Standing persistence | `manage_consultation action=request` | 92.6 | `adjustReputation(booked, COUNTERPARTY.agronomist, +1, 'consultation booked', clock)` and the same for `COUNTERPARTY.cropConsultant`; settlement applies `+1` unless `seek_second_opinion` (`-1`); cancel applies `-1` to both | `state.reputation.counterparties` (bounded 0..100) | `manage_consultation action=status` returns `cropConsultantStanding` (score, band, price, terms) | not in NAV | `engine/consultation.ts#requestConsultation`, `#advanceConsultationNight`, `#cancelConsultation`, `#cropConsultantStanding`; `engine/reputation.ts#COUNTERPARTY`, `#adjustReputation`, `#counterpartyReputationMultipliers` | source-verified |
| Reliability applied consistently | n/a | n/a | `uniform(seed, 'consult.reliability', clock.day, 'reply:'+id, 0)`; `skill = 0.86 * briefQuality`; `confidence = clamp(round((skill - 0.12 + (draw-0.5)*0.2)*1*1000)/1000, 0.3, 1)` | `confidence` 0..1; `suggestion` in `CONSULT_SUGGESTIONS` (invariants) | alert carries `confidence` and `suggestion`; `status` returns them | n/a | `engine/consultation.ts#advanceConsultationNight`, `#SPECIALISTS`; `engine/core/rng.ts` (stream allowlist) | source-verified |
| Conflict durable | same | 92.6 | `conflictOfInterest: SPECIALISTS.agronomist.conflict` (true) written at booking; `conflictNoted: true` written at reply; never read from args | invariant: `conflictOfInterest === specialist.conflict` | `status` and alerts expose `conflictOfInterest`/`conflictNoted`; `consultationAlerts` message includes `(conflict disclosed)` | n/a | `engine/consultation.ts#requestConsultation`, `#advanceConsultationNight`; `engine/state/invariants-extra.ts#assertConsultationState` | source-verified |
| Second opinion possible | `manage_consultation action=resolve_second_opinion` (`id`, optional `secondId`) | 92.6 | `resolveSecondOpinion` requires a resolved reply with matching topic and an unclear outcome; computes `secondOpinion` from the free `extension_bulletin` draw or a supplied second paid consult; then `cleared` satisfies `sprayThresholdBlock` | `secondOpinion` persisted and validated by `isValidSecondOpinion` | `status` returns `secondOpinion`; alert carries it | free (no ledger post) | `engine/consultation.ts#resolveSecondOpinion`; `tools/registry/field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Asymmetry / dead standing key | `manage_consultation action=status` | 92.6 | `cropConsultantStanding` reads `COUNTERPARTY.agronomist` only; nothing reads `COUNTERPARTY.cropConsultant` | both keys written | `price`/`terms` published but unused for the fee | n/a | `engine/consultation.ts#cropConsultantStanding`; `engine/reputation.ts#counterpartyReputationMultipliers` | source-verified |

## Trace

1. **Write symmetry.** A booking raises both agronomist keys by 1 (the
   `S-02` fix guaranteed `cancelConsultation` subtracts 1 from both keys as
   well). Settlement moves both by the same delta.
2. **Settlement delta.** `advanceConsultationNight` uses
   `delta = suggestion === 'seek_second_opinion' ? -1 : 1`. So a net +1 booking
   followed by a `seek_second_opinion` reply returns the score to neutral.
3. **Published band.** `reputationBand` maps 85+ to `trusted`, 65+ `good`,
   35+ `neutral`, 15+ `watch`, else `blacklisted`; the neutral start is 50.
   The agronomist never affects NAV.
4. **Readout.** `cropConsultantStanding(state)` returns
   `{ score, band, price, terms }` from `counterpartyReputationMultipliers(state,
   COUNTERPARTY.agronomist)`. Nothing applies `price` to the fee (AGRO-03).
5. **Stream determinism.** The reply draw is on the isolated
   `consult.reliability` stream, keyed on `clock.day` and the record id, so a
   second call on a subsequent Night with the same seed reaches the same
   confidence for that record id; no caller can influence the draw.

## Defects touching this stage

- **AGRO-03 (Low):** the published `price`/`terms` multipliers from
  `cropConsultantStanding` are inert (fee fixed at 15,000¢), and the
  `COUNTERPARTY.cropConsultant` key is written but never read.
- **AGRO-01/AGRO-02 (Medium):** the second-opinion recovery path's post-clear
  hint and its free day-roll-able draw.
- **Resolved (do not re-report):** `S-02` is fixed in current source —
  `cancelConsultation` applies `-1` for both `agronomist` and `crop_consultant`,
  mirroring the request-side `+1`.
