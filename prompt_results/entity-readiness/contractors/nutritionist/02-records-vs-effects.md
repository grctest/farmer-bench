# 2. What it actually does versus what it only records

## Scope

Verify a consultation yields a suggestion on the `consult.reliability` stream
and does not itself change feed inventory, FCR or herd state; the real effect
must come from a subsequent ration/feed action. Check no hidden caller turns
advice into a free ration change, conflict-driven advice is distinguishable
from an executed action, and no path lets the fee alone improve production.

## Evidence matrix

| Check | Tool / schema | Registration / availability | Handler | Mutation | Night / scheduler | Persistence / invariant | Observation | Ledger / NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Reply generation | `manage_consultation action=status` / notice | `advanceConsultationNight` | rng `consult.reliability` | writes `confidence`, `suggestion`, `conflictNoted` only | Night finance composer | `assertConsultationState` | `CONSULT_REPLY_READY` notice + `consultationAlerts` | none | `advanceConsultationNight` | source-verified |
| No state effect at reply | — | — | no `state.livestock` write | none | Night | unchanged | alert | none | `consultation.ts:629-830` | source-verified |
| Advice execution | `manage_consultation action=apply_advice` | same tool, M/A/E | `applyNutritionistAdvice` | `apply_advice` only | immediate (tool) | `adviceApplied` idempotency | `enablingTool` in data | none (inventory → feed reserve, value-neutral) | `applyNutritionistAdvice` | source-verified |
| Conflict vs executed | record fields | — | conflict gate | `SECOND_OPINION_REQUIRED` / `ADVICE_EXPIRED` | — | `conflictOfInterest`, `conflictNoted`, `secondOpinion` | alert text "(conflict disclosed)" | — | `applyNutritionistAdvice` | source-verified |
| Fee-only production | — | — | request posts fee only | no herd/feed write | — | — | — | expense only | `requestConsultation` | source-verified |
| Hidden free ration change | search `consultationsFor` callers | only consultation + crop-hold | — | none | — | — | — | — | `rg` over `src/` | source-verified |

## Trace

- **Advice vs records:** `requestConsultation` stores a pending
  `ConsultationRecord` (no suggestion, no confidence). On the arrival day
  `advanceConsultationNight` draws on the isolated `consult.reliability`
  stream and persists `confidence`, `suggestion`, `conflictNoted` (and
  `expiresYearIndex/Day`). It writes no herd, inventory or ledger state.
- **Real effect:** only `manage_consultation action=apply_advice` →
  `applyNutritionistAdvice` changes herd state (ration id, feed-lot components,
  feed reserve, minerals stamp) and consumes kg feed lots. It does not post a
  ledger entry (the feed value was already capitalised in inventory and is
  moved to `feedReserveValueCents`).
- **Conflict separability:** the record exposes `conflictOfInterest` (from the
  catalog), `conflictNoted` (set at reply time from `specialist.conflict`), and
  `secondOpinion`; `apply_advice` refuses a conflicted reply until the second
  opinion is cleared. The alert message appends `(conflict disclosed)`.
- **No hidden caller:** `consultationsFor` is read by the consultation tool
  and the crop spray-hold gate only. No other module turns a nutrition reply
  into herd/feed state.
- **Fee alone:** booking debits `professional_fees` and credits `cash`; the
  reply and fee do not touch production.

## Caveat

The *effective* half of this stage is blocked by NUTR-01: a real conflicted
nutrition reply is `seek_second_opinion`, and after clearing the second opinion
`apply_advice` still returns a no-op. So the design distinguishes advice from
effects, but the effect path cannot be reached for the nutritionist.

## Stage outcome

**Executed/Effective: partially functional.** The separation is correct and no
hidden free effect exists; NUTR-01 blocks the subsequent ration change.
