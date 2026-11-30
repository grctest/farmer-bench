# Stage 2 — Retention

**Verdict: Functional for controlled outlets; "days blocked" is modelled as a fixed derate rather than an ageing retention.**

## Design intent

`lat.md/land-water.md#Drainage` describes tile systems, outlets and coefficients; the lens requires a blocked outlet to retain a *growing* share of rainfall and delay field reopening.

## What works

- [source-verified] `controlledDrainageRetention` (`water-operations.ts:614-627`) returns 0 unless `outletControl === 'controlled'`, then `min(0.6, 0.35 + min(age,30)/100)` where `age = currentDay - outletSetDay` — it grows for 30 days and is bounded at 0.6.
- [runtime-probed] Seed day = set day → **0.35**; 30 days later → **0.60**.
- [source-verified] `tile-drainage.ts#outletControlFactor` (`:6-16`) converts retention into `1 - retention` flow, and `effectiveDrainageCoefficientMmPerDay` (`:178-196`) multiplies it with condition, blowout, blocked-outlet and asset-service factors.
- [runtime-probed] A controlled, otherwise-new 12 mm/day tile on day 30 yields an effective coefficient of **7.8 mm/day** and trafficability gain **0.1625** (vs 12 and 0.25 free-draining).

## What is broken or missing for the agent

- [source-verified] The `outletBlocked` seam is a constant 0.25 multiplier in `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185`) with no `blockedSetDay` and no call to `controlledDrainageRetention`, so simply blocking an outlet does **not** produce a growing retained share as the prompt describes (D-01).
- [source-verified] `setDrainageBlocked` only locates/validates the field (`water-operations.ts:~560-610`); it does not stamp a day.

## How to fix

- Add `outletBlockedSetDay` to `FieldDrainage`, stamp it in `setDrainageBlocked`, and derive the blocked derate from `controlledDrainageRetention` (or a dedicated growing blocked-retention curve) instead of the fixed 0.25 (D-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: controlledDrainageRetention is consumed (:282); fixed 0.25 derate (Medium) remains open.
