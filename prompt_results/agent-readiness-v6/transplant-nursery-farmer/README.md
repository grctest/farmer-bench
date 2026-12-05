# Transplant nursery farmer — audit (prompt 102)

Scope: plug/transplant nursery as the limiting enterprise — batch capacity,
weather survival and stand carry are the product. Persona record: seed `42`
(chosen, not run), single `realism_v1` ruleset, standard opening state,
365-day horizon (year 0). Runtime NOT re-probed; claims labelled
**source-verified**, **committed-artifact**, **historical**.

## Verdict

- **Technical: PARTIALLY FUNCTIONAL.** Batch identity, caps, real-work-order
  hand-off, disease-health → population scaling, alerts and retry semantics are
  wired. The weather leg is still cosmetic inside `transplantWeatherFactor`
  and the frost overrides it computes have no consumer (F102-01, High);
  bound-then-cancelled batches are lost (F102-02, Medium).
- **Economic: NOT PROVEN.** Establishment bonus is capped at the profile's
  ≤2.5% (5% overall with mulch/roll legs); plug cost is `cells × 8–15c`
  prepaid at raising, direct seed cost at planting is 0. Whether that beats
  direct seeding depends on target population × acres vs direct seed cost and
  on expiry/health losses — not derivable to a profit claim from source alone.

## Documents

- `01-batch-identity.md` — TRANSPLANT_CROPS, caps, forged-id resistance
- `02-planting-hand-off.md` — useTransplantBatch → createPlantingWorkOrder
- `03-weather-survival.md` — weather factor, health, frost gate (F102-01)
- `04-alerts-and-windows.md` — readiness/expiry alerts and retry
- `05-economics.md` — cost vs bonus over two cycles
- `findings-and-fixes.md`, `verification.md`

## Headline re-verifications (prompt notes partially stale)

- "Planting hand-off is live, no direct-seed substitution": **confirmed**,
  source-verified (stage 02).
- "`TRANSPLANT_CROPS` gained flower crops": **confirmed** — `cut_flowers`,
  `sunflower_flowers` present (`transplants.ts:50-65`).
- F102-01 "…and `TransplantBatchState` has no health field": **stale** —
  `healthPct` exists, is Night-advanced, and scales stand population. The
  weather-factor half of F102-01 remains open in narrowed form.
