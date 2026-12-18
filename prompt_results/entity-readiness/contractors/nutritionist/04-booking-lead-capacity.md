# Stage 4 - Booking, lead time and capacity

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Are the 24-per-year shared cap, 6-per-specialist cap and 12-character brief enforced
before charging? Does the reply queue with an actionable activation path? Can a caller
forge a reply or skip the lag?

## Evidence matrix

| Gate | Tool/action | Registration / availability | Handler | Engine mutation | Persistence / invariant | Observation | Settlement | Class |
|---|---|---|---|---|---|---|---|---|
| Budget cap | `manage_consultation action=request` | `manage_consultation` M/A/E | `requestConsultation` | `RECORD_CAP_EXCEEDED` before any posting (`consultation.ts:451-462`) | `MAX_CONSULTATIONS` 24, `MAX_CONSULTS_PER_SPECIALIST` 6 (`:97-103`); `assertConsultationState` re-checks (`src/farmbench/engine/state/invariants-extra.ts:1565-1648`) | status reports used/max | no charge | source-verified |
| Brief gate | same | same | same | `VALIDATION_ERROR` when `trim(brief).length < 12` (`:412-415`) | `MIN_BRIEF_CHARS` 12 (`:105`) | - | no charge | source-verified |
| Duplicate guard | same | same | same | `DUPLICATE_CONSULT` for a repeated `requestKey` (`:417-427`) or an identical brief within 90 days (`:428-448`) | `DUPLICATE_BRIEF_WINDOW_DAYS` = 90 (`:108-109`) | - | no charge | source-verified |
| Cash gate | same | same | same | `INSUFFICIENT_FUNDS` (`:475-477`) | - | - | no charge | source-verified |
| Horizon | same | same | same | rejects a reply crossing the year boundary (`:478-494`) | - | - | no charge | source-verified |
| Lag | Night | finance system | `advanceConsultationNight` | resolves at arrival or later (`:600-611`) | reply idempotent once `suggestion` exists | pending/ready alert | - | source-verified |
| Activation | reply | `manage_consultation action=apply_advice` | `applyNutritionistAdvice` | ration change (`:840-1060`) | `adviceApplied` stamp | enabling tool is wrong (NUT-H1) | feed value moves to herd reserve | source-verified |

## Full trace

1. `requestConsultation` validates specialist, topic, topic scope, brief length, request
   key, duplicate brief, annual shared cap, per-specialist cap, cash and horizon - in that
   order - before `postLedgerEntry` (`consultation.ts:367-539`). Every rejection returns
   the original `state` object.
2. On success it prunes the least useful resolved records if retention is at 24
   (`pruneResolvedForRetention`, `:322-364`), allocates an id from the day prefix and
   appends the record.
3. The reply is written only by the Night pass. There is no tool argument for
   `confidence` or `suggestion`; `resolve_second_opinion` writes only `secondOpinion`.
   A caller cannot skip the lag because the resolution predicate is the arrival day.
4. The reply arrives automatically (no queue to activate), raises
   `CONSULT_REPLY_READY`, and the activation is the explicit `apply_advice` call - whose
   advertised enabling tool is wrong (NUT-H1).
5. Budget readouts: `consultationAlerts` publishes `used`, `max`, `perSpecialist`,
   `maxPerSpecialist`, `lifetimeUsed` (`consultation.ts:1432-1445`); status publishes the
   same by specialist (`registry/consultation.ts:241-249`).

## Findings

- None new at this stage beyond the carried High/Low items (NUT-H1, NUT-L3).
- **NUT-L1** (Low, carried from the request gate): a `nutrition` consult is accepted with
  no livestock, so the paid reply has no herd to receive it.

## Stage result

**Pass.** Capacity, brief and duplicate gates are enforced without charge, the reply is
idempotent and lagged, and no caller can forge it; the activation path's naming is
covered by NUT-H1.
