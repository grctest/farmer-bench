# Findings and fixes - transplant nursery farmer

Ranked. Each finding has id, severity, evidence class, file/symbol, why, exact fix, and positive/negative regression scenarios. No Critical or High findings remain in current source.

## Counts

Original pass: 0 Critical, 0 High, 1 Medium, 3 Low. After the enhancement pass (below): 0 Critical, 0 High, 2 Medium, 3 Low.

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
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
- Re-verified: `crop-completion.ts:999` (the `??` chain), `crop-completion.ts:1233` (harvest persists `establishmentBonusPct: 0`), `observe-views.ts:582` (mirrored readout), `yield.ts:499-514` (prior clamped to `MAX_ESTABLISHMENT_BONUS`). Source-verified.
- Fix assessment: Valid as written. `establishmentBonusPct()` already clamps the prior to `MAX_ESTABLISHMENT_BONUS` (`yield.ts:504-507`), so the explicit `Math.min` is defensive rather than required; applying the same expression at both read sites is the important part.

---

## F102-L1 - Low - source-verified

- Severity: Low (advertised stage name "weather survival" is materially stronger than the implementation).
- File/symbol: `src/farmbench/engine/transplants.ts#transplantWeatherFactor` (lines 342-351).
- Why: the factor floors at `0.9`; frost can only reduce establishment by 10% and can never kill a batch. Batch mortality comes solely from greenhouse disease (`advanceTransplantNight`, lines 447-458). The stage intent "a weather-killed plug cannot become a full-value crop" is satisfied only because weather cannot kill at all.
- Exact fix: either add a weather-driven batch health/mortality term in `advanceTransplantNight` (or in `useTransplantBatch`) or rename/document the factor as a mild establishment haircut so agents do not over-insure against frost.
- Positive regression scenario: a hard-frost day (tMinC <= 0) with low batch health must reduce stand materially (or kill the batch), and the alert must say so.
- Negative regression scenario: a mild day (tMinC > 5) leaves factor `1` and stand unchanged.
- Re-verified: `transplants.ts:342-351` - `tMinC <= 0` -> 0.9, `tMinC <= 5` -> 0.95, else 1; mortality exists only through disease pressure in `advanceTransplantNight` (`transplants.ts:447-458`). Source-verified.
- Fix assessment: Valid as written. The rename/document option is the low-risk path; any weather mortality term must not double-count the disease health loss.

---

## F102-L2 - Low - source-verified

- Severity: Low (message/enabling-tool drift).
- File/symbol: `src/farmbench/engine/transplants.ts#transplantAlerts` (lines 504-525) vs `raiseTransplants` pruning (lines 263-266).
- Why: an expired batch alert says "call raise_transplants", but `raiseTransplants` prunes the expired batch rather than recovering it. The hint reads like recovery when it is a write-off.
- Exact fix: change the expired message/enabling tool to state the batch will be discarded, e.g. "batch expired; raise a new batch (the expired one is pruned)".
- Positive regression scenario: expired batch -> alert text names discard-and-restart and `raise_transplants` removes it.
- Negative regression scenario: ready (not expired) batch -> alert points at `plant_transplants` and the batch survives.
- Re-verified: `transplants.ts:504-525` (expired message and both `requires`/`enablingTool` name `raise_transplants`), pruning at `transplants.ts:263-266`. Source-verified.
- Fix assessment: Valid as written.

---

## F102-L3 - Low - source-verified

- Severity: Low (hidden state / silent no-op).
- File/symbol: `src/farmbench/engine/transplants.ts#advanceTransplantNight` (lines 443-446).
- Why: if the nursery field has no `greenhouseClimate`, health is never updated (no disease loss, no recovery), so the batch silently stays at 100% regardless of conditions.
- Exact fix: default to a documented climate basis or emit an observation that the nursery has no climate control so health cannot change.
- Positive regression scenario: nursery without climate -> status/alert discloses that health is static.
- Negative regression scenario: nursery with climate -> health moves with disease pressure as today.
- Re-verified: `transplants.ts:443-446` (`climate === undefined || health <= 0` returns the batch unchanged). Source-verified.
- Fix assessment: Valid as written.

---

## Resolved prior claim (not re-reported as open)

- F102-01 (previously High): `TransplantBatchState` now has `healthPct` (`transplants.ts:82`) and the health factor reaches stand population in both field (`crop-completion.ts:933`) and zone (`crop-zone-commit.ts:278`) paths. A batch at 0 health establishes zero. Not reproducible; see `stage-3-weather-survival.md`.
- Re-verified: `transplants.ts:82` (`healthPct?`), `transplants.ts:214-220` (0 health -> factor 0), `crop-completion.ts:922-934`, `crop-zone-commit.ts:270-279`. The prior High is confirmed resolved in current source.

---

## New findings (enhancement pass)

## NEW-01 - Medium - source-verified

- Severity: Medium (partial mechanic: the paid-for transplant premium is under-applied by 100x on zoned fields).
- File/symbol: `src/farmbench/tools/registry/crop-animal-expansion.ts:1009-1012` (writes `transplantBonusPct: destinationField.transplantBonusPct ?? 0` into `effectData`) vs `src/farmbench/engine/crop-zone-commit.ts:280-287` (`seedQuality * (1 + transplantBonusPct / 100)`).
- Why: `field.transplantBonusPct` is a fraction, not a percentage. It is set as `profile.establishmentBonusPct * 100 * effectiveHealthFactor / 100` (e.g. 0.02 for pumpkin) at `transplants.ts:402-409`, and the invariant bounds it to `0..0.05` (`invariants-foundation.ts:95-98`). The non-zoned field path consumes it as a fraction through `establishmentBonusPct()` (`crop-completion.ts:996-1000`, legs of 0.025 in `yield.ts:492-514`). The zone commit divides it by 100 again, so a 2% premium is settled as 0.02% - effectively erasing the transplant leg on every zoned field while the same bonus works on unzoned fields.
- Exact fix: drop the `/ 100` at `crop-zone-commit.ts:287` (`seedQuality * (1 + transplantBonusPct)`), clamping the result with `MAX_ESTABLISHMENT_BONUS` for parity with the field path; keep `effectData.transplantBonusPct` in the same fraction unit as the field marker. (Alternative, less consistent: store `transplantBonusPct * 100` at `crop-animal-expansion.ts:1011-1012` and keep the consumer.)
- Positive regression scenario: raise and plant a transplant into a zoned field; `effectData.transplantBonusPct` is 0.02 and the settled stand quality multiplier is 1.02, not 1.0002.
- Negative regression scenario: a zoned field planted without a transplant has `transplantBonusPct` 0 and unchanged seed quality; a 0.05 bonus is capped at `MAX_ESTABLISHMENT_BONUS` and never applied twice.

---

## Enhancement pass summary

| ID | Original severity | Disposition | Evidence |
| --- | --- | --- | --- |
| F102-N1 | Medium | Confirmed | `crop-completion.ts:999`, `:1233`; `observe-views.ts:582` |
| F102-L1 | Low | Confirmed | `transplants.ts:342-351` |
| F102-L2 | Low | Confirmed | `transplants.ts:504-525`, `:263-266` |
| F102-L3 | Low | Confirmed | `transplants.ts:443-446` |
| F102-01 (resolved claim) | High (prior) | Confirmed resolved | `transplants.ts:82`, `:214-220`; `crop-completion.ts:922-934`; `crop-zone-commit.ts:270-279` |
| NEW-01 | - | New (Medium) | `crop-animal-expansion.ts:1009-1012`; `crop-zone-commit.ts:280-287` |

Counts: confirmed 4, corrected 0, invalidated 0, new 1. Runtime not re-probed; all dispositions are source-verified.
