# Findings and fixes - transplant nursery farmer

Ranked. Each finding has id, severity, evidence class, file/symbol, why, exact fix, and positive/negative regression scenarios. No Critical or High findings remain in current source.

## Counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

---

## F102-N1 - Medium - source-verified

- Severity: Medium (material agent friction / economically exploitable second cycle).
- File/symbol: `src/farmbench/engine/crop-completion.ts` line 999 (`priorBonusPct: field.establishmentBonusPct ?? field.transplantBonusPct ?? 0`); mirrored readout at `src/farmbench/engine/observe-views.ts` line 582.
- Why: `??` only falls through on `null`/`undefined`. After any harvest, `establishmentBonusPct` is persisted as `0` (`crop-completion.ts:1233`), so on the next cycle the transplant bonus stored in `field.transplantBonusPct` is silently ignored. The first-cycle bonus works only because `establishmentBonusPct` is still `undefined` then. This makes the strategy non-repeatable and drops the paid-for plug premium.
- Exact fix: combine the two persisted legs instead of nullish-coalescing, e.g.
  `priorBonusPct: Math.min(MAX_ESTABLISHMENT_BONUS, (field.establishmentBonusPct ?? 0) + (field.transplantBonusPct ?? 0))`
  and apply the same expression at `observe-views.ts:582`.
- Positive regression scenario: field with `establishmentBonusPct = 0`, `transplantBonusPct = 0.02`, mulch/roll not in window -> settlement prior bonus must be `0.02` and realized yield must exceed the no-transplant control by the corresponding factor.
- Negative regression scenario: field with `establishmentBonusPct = 0` and no transplant -> prior bonus stays `0`; a field with `establishmentBonusPct = 0.03` and `transplantBonusPct = 0.02` must not exceed `MAX_ESTABLISHMENT_BONUS`.

---

## F102-L1 - Low - source-verified

- Severity: Low (advertised stage name "weather survival" is materially stronger than the implementation).
- File/symbol: `src/farmbench/engine/transplants.ts#transplantWeatherFactor` (lines 342-351).
- Why: the factor floors at `0.9`; frost can only reduce establishment by 10% and can never kill a batch. Batch mortality comes solely from greenhouse disease (`advanceTransplantNight`, lines 447-458). The stage intent "a weather-killed plug cannot become a full-value crop" is satisfied only because weather cannot kill at all.
- Exact fix: either add a weather-driven batch health/mortality term in `advanceTransplantNight` (or in `useTransplantBatch`) or rename/document the factor as a mild establishment haircut so agents do not over-insure against frost.
- Positive regression scenario: a hard-frost day (tMinC <= 0) with low batch health must reduce stand materially (or kill the batch), and the alert must say so.
- Negative regression scenario: a mild day (tMinC > 5) leaves factor `1` and stand unchanged.

---

## F102-L2 - Low - source-verified

- Severity: Low (message/enabling-tool drift).
- File/symbol: `src/farmbench/engine/transplants.ts#transplantAlerts` (lines 504-525) vs `raiseTransplants` pruning (lines 263-266).
- Why: an expired batch alert says "call raise_transplants", but `raiseTransplants` prunes the expired batch rather than recovering it. The hint reads like recovery when it is a write-off.
- Exact fix: change the expired message/enabling tool to state the batch will be discarded, e.g. "batch expired; raise a new batch (the expired one is pruned)".
- Positive regression scenario: expired batch -> alert text names discard-and-restart and `raise_transplants` removes it.
- Negative regression scenario: ready (not expired) batch -> alert points at `plant_transplants` and the batch survives.

---

## F102-L3 - Low - source-verified

- Severity: Low (hidden state / silent no-op).
- File/symbol: `src/farmbench/engine/transplants.ts#advanceTransplantNight` (lines 443-446).
- Why: if the nursery field has no `greenhouseClimate`, health is never updated (no disease loss, no recovery), so the batch silently stays at 100% regardless of conditions.
- Exact fix: default to a documented climate basis or emit an observation that the nursery has no climate control so health cannot change.
- Positive regression scenario: nursery without climate -> status/alert discloses that health is static.
- Negative regression scenario: nursery with climate -> health moves with disease pressure as today.

---

## Resolved prior claim (not re-reported as open)

- F102-01 (previously High): `TransplantBatchState` now has `healthPct` (`transplants.ts:82`) and the health factor reaches stand population in both field (`crop-completion.ts:933`) and zone (`crop-zone-commit.ts:278`) paths. A batch at 0 health establishes zero. Not reproducible; see `stage-3-weather-survival.md`.
