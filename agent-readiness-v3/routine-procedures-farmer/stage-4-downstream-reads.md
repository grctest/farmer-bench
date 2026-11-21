# Stage 4 — Downstream reads

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Welfare and husbandry` says welfare scores affect premiums and husbandry tracks discipline; `lat.md/livestock-systems.md#Routine procedures` frames records as "bounded herd records that downstream systems can read". `lat.md/compliance-trade#Food safety` says withdrawal periods and lot traceability gate animal sales. The intended loop: a banked procedure record should be legible to welfare/health/sale-gate checks, and a complication should change sale eligibility or price.

## What works now

- **Health -> welfare is wired.** `herdWelfare` includes `healthScore = round(clamp(herd.healthPct)*0.2)` (`src/farmbench/engine/livestock-welfare.ts:101`), and `welfarePremiumMultiplier` prices the score (`:62-78`). The sale path reads it: `sellLivestockProduct` computes a head-weighted `welfareScore` and `welfareMultiplier` from `herdWelfare` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:435-450`).
- **Complication -> health -> welfare is observable.** Probe: `tag_id` complication moved health 100 -> 95 and `herdWelfare().score` 80 -> 79.
- **Vet/withdrawal sale gate is real.** `checkLivestockSaleAllowed` reads treatment records and enforces the longest outstanding withdrawal (`src/farmbench/engine/livestock-health.ts:88-130`); the sale path calls it for milk (registry-livestock-sales.ts:388-395) and residue tests use `matchingWithdrawalActive` (`:272-277`).
- **Procedure records are readable** via `manage_livestock inspect` (stage 1), so the record itself is not lost.

## What is broken / missing now

- **`herdDiscipline` ignores procedures.** The Night husbandry pass keys on feed Lot, parasite programme, brooder, etc. (`src/farmbench/engine/livestock-husbandry.ts:98+`), never `herd.procedures`. A well-handled herd gets no nightly discipline credit for dehorning/trimming/checks.
- **Sale gate ignores procedures.** `checkLivestockSaleAllowed` takes only `treatments` (livestock-health.ts:88-93) and never `procedures`; `sellLivestockProduct` reads `herdWelfare`, treatments and disease but never a procedure record. A tagged/dehorned animal has no sale-access advantage over an unhandled one.
- **Welfare signal is numerically negligible.** With `healthScore = round(healthPct*0.2)`, a `welfareDelta` of +1 (dehorn/castrate/tag/dental) or +2 (hoof trim) almost always rounds to the same integer; on a full-health herd (100) the value is already capped. Probe: 20 successful procedures over a season changed NAV only by their cash cost; the average-health difference (97.83 vs 97.79) never reached cash because no sale happened. Downstream reads technically exist but do not pay.
- **No procedure-specific alert or report.** `buildObservation` surfaces care/health/treatment alerts but no `procedure` alert; the agent never sees "complication on H-002 needs follow-up" (stage 1 fix).
- **Prompt citation drift (F9):** the prompt names `src/farmbench/engine/livestock-health.ts#assessTreatmentPrecision`; the symbol is actually exported from `src/farmbench/engine/livestock-husbandry.ts:688`, which the handler imports (`registry-livestock-husbandry.ts:27`). `livestock-health.ts` owns `recordTreatment` (`:32`), `withdrawalTicksRemaining` (`:62`) and `checkLivestockSaleAllowed` (`:88`).

## Exact fixes

1. Add a `husbandryProcedureScore(herd, clock)` helper in `src/farmbench/engine/routine-husbandry.ts` that counts non-complicated records by procedure within the year, and fold it into `herdWelfare` (`src/farmbench/engine/livestock-welfare.ts:81+`) as a dedicated `procedureScore` channel (bounded, e.g. 0-5 points) so records reach `welfarePremiumMultiplier` and the sale multiplier.
2. In `sellLivestockProduct` (`registry-livestock-sales.ts:435-450`), multiply by a procedure-compliance factor derived from the helper, or gate a welfare premium band on documented dehorn/tag/trim records; ensure cash, not only response data, changes.
3. In `herdDiscipline` (`livestock-husbandry.ts:98+`), add a bounded health/gain credit when current-year procedure records are present and no complication is outstanding, leaving absent-record herds byte-identical.
4. Make complication records set a `followUpDue` field and have `buildObservation` emit a high-severity `procedure` alert naming the enabling tool (`manage_livestock action=treat`) until resolved.
5. Correct the prompt/doc reference: point section 4 (and `lat.md/livestock-systems.md` if needed) at `livestock-husbandry.ts#assessTreatmentPrecision` vs `livestock-health.ts#recordTreatment` accurately.
6. Regression test: with a fixed seed, a herd with documented procedures must settle a higher sale cash amount than an otherwise identical unhandled herd.
