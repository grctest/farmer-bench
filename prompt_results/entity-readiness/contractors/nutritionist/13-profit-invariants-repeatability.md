# 13. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season through consult fee, reply, ration
changes, FCR/production outcome and NAV; repeat to prove budget limits, conflict
flag and standing persist. Prove guard paths fail safely (out-of-scope brief,
exhausted budget, conflict without second opinion, unsafe copper advice, 0%
cash). Report technical support and economic viability separately; neither the
12,000¢ fee nor one seed establishes this specialist's profitability.

## Fixed frame

- Seed `contractors-nutritionist`; ruleset `realism_v1`; opening
  `buildStartingState(loadCatalogBundle())` + dairy herd `H-NA` (20 head) +
  four TMR feed lots (100 kg each: hay, silage, cattle-grain, mineral-mix);
  horizon 365 days (1,460 ticks).

## Evidence matrix

| Check | Mechanism | Mutation | Persistence / invariant | Symbol | Evidence |
|---|---|---|---|---|---|
| Fee budget | 12,000¢ × ≤ 6 nutritionist/year (≤ 24 all specialists) | debit `professional_fees` / credit `cash` | `assertConsultationState` caps; per-year counting | `requestConsultation` | source-verified |
| Fee range | 11,400..12,600 (standing 100..0) | — | invariant ±10% | `requestConsultation` | source-verified |
| Reply resolution | Night arrival only | `confidence`, `suggestion` | `consult.reliability` deterministic per seed/day/id | `advanceConsultationNight` | source-verified |
| Conflict → second opinion | conflicted `treat`/`change_plan` → `seek_second_opinion` | — | `conflictNoted` | `advanceConsultationNight` | source-verified |
| Apply idempotency | `adviceApplied` guard | herd/inventory once | `PRECONDITION_FAILED` on repeat | `applyNutritionistAdvice` | source-verified |
| Ration change outcome | `evaluateRation` → `herdDiscipline` | gain/yield multiplier | persisted `feedLot.components` | `livestock-husbandry.ts` | source-verified |
| NAV | `scoreFarmRun` / `computeNav` | fee = cash drop; feed transfer value-neutral | no double count | `scoring.ts` | source-verified |
| Invariants | `assertStateInvariants` | — | consultation cap/ids/cost/brief/conflict/expiry checked | `invariants-extra.ts#assertConsultationState` | source-verified |
| Guard: out-of-scope | `VALIDATION_ERROR` | none | cash unchanged | `requestConsultation` | source-verified |
| Guard: budget | `RECORD_CAP_EXCEEDED` | none | cash unchanged | `requestConsultation` | source-verified |
| Guard: conflict hold | `SECOND_OPINION_REQUIRED` | none | herd unchanged | `applyNutritionistAdvice` | source-verified |
| Guard: copper | `COPPER_RISK` (unreachable; NUTR-04) | none | herd unchanged | `applyNutritionistAdvice` | source-verified |
| Guard: 0% cash | `INSUFFICIENT_FUNDS` | none | cash/reputation unchanged | `requestConsultation` | source-verified |

## Season reconciliation (source-derived, not probed)

- **Maximum fee spend:** 6 nutritionist consults in year 0 = 72,000¢ at neutral
  standing; the shared cap would allow 24 total across specialists. No cash is
  recovered by the reply.
- **Expected economics at neutral standing:** a long brief (≥80 chars; quality
  capped at 1) yields confidence `0.82 - 0.10 + noise`; the recorded seed's
  day-3 draw is `0.635` (source arithmetic), giving `treat` → conflict rewrite
  → `seek_second_opinion`, so the first 12,000¢ consult is advisory-only,
  standing nets zero (book +1, reply −1), and no ration changes. Repeating the
  same fixed seed reproduces this identically.
- **Only measurable production effect** would be on a `change_plan`/`treat`
  path (NUTR-01 blocks it from real state); therefore the 12,000¢ fee alone has
  no positive production effect and the entity cannot be shown profitable from
  source or one seed.
- **NAV:** the fee reduces cash by 12,000¢ (expense), no asset is created; a
  hypothetical ration apply is value-neutral (inventory → herd feed reserve).
- **Persisted state:** consultation record, reply, expiry, `conflictNoted`,
  `secondOpinion` and the fee posting all survive ticks and a year boundary
  (absolute-date expiry, monotonic ledger ids, invariant validation).

## Repeatability and guard paths

- **Repeat:** budget caps are counted per `requestedYearIndex`; retained
  cross-year records do not consume the new year's 24/6 allowance. The same
  seed + opening reproduces the same `consult.reliability` draws and conflict
  flag.
- **Conflicting/unsafe advice:** out-of-scope and short-brief requests reject
  before charge; 0% cash rejects; a conflicted reply cannot be applied without a
  cleared second opinion; a copper-unsafe mineral is never selected by the
  ration card.
- **No harness fault:** all emitted codes are registered in `TOOL_RESULT_CODES`.

## Technical vs economic result

- **Technical support:** Partially functional. Booking, fee, lag, reply,
  observation, standing, invariants and ledger are wired; the ration-change
  half of the loop is blocked (NUTR-01) and mineral/copper substance is partial
  (NUTR-02/04/05).
- **Economic viability:** Not probed and not established. With the current
  conflict path, a paid nutritionist consult produces no ration change, so the
  12,000¢ fee is a net cost; no claim of entity profitability is made.

## Stage outcome

**Repeatable: functional on the consult/admin loop; Effective/profitable
path not demonstrated.** Fixed-seed 365-day season remains technically
completable but the specialist's economic effect is not reachable from real
state.
