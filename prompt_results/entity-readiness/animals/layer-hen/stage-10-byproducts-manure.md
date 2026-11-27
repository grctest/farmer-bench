# Stage 10 — Byproducts and manure (layer)

Intent: 0.025 kg/hen/day manure accumulates via the tick, is distinct from bedding, and respects nutrient rules.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 0.025 kg/head/day | source-verified | `animals.json layer.daily_manure_kg_per_head=0.025`; `calibrated-livestock.ts:70-75` same value. |
| Tick accumulation | source-verified | `advanceHerdForTick:663` updates herd manure state; nutrient flows in `nutrient-herd-detail.md` consumers. |
| Distinct from bedding | source-verified | bedding is a `care` ledger field (`care.ts`), manure is herd/inventory quantity — separate state paths. |
| Persistence across phase boundary | not re-probed | no dispatcher run executed. |

## Works
Manure rate is single-sourced and consumed by the live tick; bedding and manure do not silently convert.

## Broken / missing
No fixed-seed tick probe was run, so cross-phase persistence is source-derived only.

## Fix
Add a seeded `runTick` regression asserting `manureKg` increases by `head × 0.025` per day and survives `endPhase`.

**Regression:** positive 60 hens → 1.5 kg/day; negative stale bedding does not increase saleable manure.
