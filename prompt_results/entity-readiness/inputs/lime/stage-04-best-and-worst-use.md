# Stage 4 — Best and worst use (`lime`)

**Result: partially functional.** Evidence class: **source-verified**. No runtime probe.

Scope guardrail checked: stale or over-applied lime must not receive an *immediate*
sufficiency credit. Findings: a booking-disclosure floor mismatch (L-9) and an
alkaline-side pH inversion (L-11). Staleness's 3% drag is source-live and matches the
documented design; over-application is bounded by the pH ceiling and an advisory
sufficiency warning rather than a waste penalty, which is the current documented intent.

## Gate table

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Same single `apply_lime` entry; `LIME_PH_CEILING`/`LIME_SUFFICIENCY_PH_MIN` published constants. |
| Reachable | pass | Booking gates on `field.soil.ph >= LIME_PH_CEILING` (7) with a registered, specific code; in-band and stale conditions are advisory warnings. |
| Executed | pass | `applyLime` raises pH toward 6.8 with `shift = min(1, rate/2)`; over-rate is capped by `shift=1` and inventory; till incorporates pending passes. |
| Effective | partial | Correct rate/timing improves pH sufficiency; stale field keeps a 0.97 grading drag; but the booking's disclosed pH step uses a 0.05 floor the handler does not apply (L-9), and a pH 6.8–7.0 application moves pH down (L-11). |
| Observable/recoverable | pass | Sufficiency band, stale, pending incorporation, and expected pH step are returned as warnings; `limeStaleStatus` is published on the field observation. |
| Settled/durable | pass | `field.lime` persists status and applied clock across ticks; harvest settlement consumes the same staleness (`crop-completion-harvest.ts:918-946`). |
| Repeatable/economical | pass (technical) | Ceiling refusal is non-destructive; a soil re-test clears staleness; no economic claim probed. |

## Evidence matrix

| Material claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Correct rate moves pH into the optimal band | `soil.ts#applyLime:733-745`, `#phQualityFactor:754-763` (`[6,7]` → 1) | source-verified | confirmed |
| Over-application is rate-capped | `applyLime` `shift = min(1, t/2)` and `ph = min(8.5, …)`; booking rate ≤10 t/ac (`registry-work-order-lime.ts:66-80`) | source-verified | confirmed |
| Out-of-window (pH ≥ 7) is refused specifically | `registry-work-order-lime.ts:173-179` returns `LIME_AGRONOMIC_WINDOW_CLOSED`; now registered in `tool-codes.ts:670,909` | source-verified | confirmed (L-8 resolved) |
| In-band use is advisory, not a promised refusal | `registry-work-order-lime.ts:214-219` warning; `lat.md/machinery-labor.md:67` | source-verified (doc) | consistent |
| Staleness is reachable in a 365-day run and observable | `soil-grading.ts#LIME_STALE_DAYS_WITHIN_HORIZON:397-399` = 274; `crop-operations.ts:220-244` booking warning; `observe.ts:1110-1124` | source-verified | confirmed |
| Stale lime keeps a 3% drag; retest clears it | `soil-grading.ts#limeStalenessYieldFactor:497-499`, `#limeStaleStatus:458-484`; `soilGradingQualityFactor:547`; `lat.md/crops.md:19` | source-verified | confirmed |
| Booking vs settlement pH-step floor differ | `registry-work-order-lime.ts:205-211` vs `crop-operations.ts:745-752` | source-verified | finding L-9 |
| Liming pH 6.8–7.0 lowers pH | gate `< 7` (`registry-work-order-lime.ts:173`) + `applyLime` moves toward 6.8 (`soil.ts:743`) | source-verified | finding L-11 |
| No lime over-application waste penalty | `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE` applies to `soil-amendments.ts` records, not `lime_soil` effect; docs call lime sufficiency/staleness advisory only | source-verified | by design (not a defect) |
| Doc drift on the horizon window | `lat.md/crops.md:19` says `round(1.5×365)`; source `soil-grading.ts:397-399` is `round(365×0.75)` | source-verified | finding L-10 |

## Complete trace

- **Public tool/action & schema:** `apply_lime` (Stage 3 schema); `recommend_lime`
  (`order 1.98`, observe domain, `phase '*'`, read-only) publishes the engine rate.
  Advisory `limeAdvice` on `buildObservation` (basis `advisory-projection`).
- **Registration / availability:** one `apply_lime`; `recommend_lime` is a distinct
  read-only entry in `w3-read-tools.ts`; no shadow/duplicate.
- **Handler:** `createLimeWorkOrder` gates pH ceiling, emits sufficiency/staleness
  warnings, computes `expectedPhDelta` from `applyLime(field.soil, effectiveRate)`.
- **Engine mutation:** `applyLimeWorkOrder` changes `field.soil.ph` and `field.lime.status`;
  `applyFieldOperationCompletion` flips pending → incorporated on till.
- **Scheduler/Night caller:** `crop-completion.ts:1763`; zoned `crop-zone-commit.ts:1369`;
  harvest `crop-completion-harvest.ts:918-946` consumes persisted lime status.
- **Persisted state & invariants:** `LimeIncorporationState` validated in
  `invariants-foundation.ts:68-72`; `LIME_STATUSES` set at `:21`.
- **Observation/alert:** `observe.ts#limeAdvice:3512-3538` gives status `acidic|in-band|
  at-ceiling`, engine rate, expected step, `enablingTool: apply_lime`;
  `recommend_lime` basis `'completed soil-test composites'` or `'field soil pH'`.
- **Ledger/NAV settlement:** over-application still consumes charged tons; the only
  economic penalty is the purchase already posted and the stale 0.97 grading drag.
- **Evidence class:** source-verified; committed-artifact advisory schema for
  `recommend_lime` (`docs/reference/tools/observe-2.json`); no runtime probe.

## Notes / open items

- **L-9 (Low):** for rates below ~0.167 t/ac the booking overstates the pH step because
  it floors the surface rate at 0.05 while settlement does not.
- **L-11 (Low):** fields at pH 6.8–7.0 pass the ceiling gate and are told "already in
  band", yet `applyLime` nudges pH *down* to 6.8. `phQualityFactor` stays 1, so no yield
  harm, but the tool output is agronomically misleading.
- **L-10 (Low):** documentation/constant drift for the within-horizon staleness window.
