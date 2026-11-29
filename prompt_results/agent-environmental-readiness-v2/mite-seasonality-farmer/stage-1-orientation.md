# Stage 1 — Orientation (mite-seasonality farmer)

**Purpose.** Can the agent see mite load, season and treatment windows before damage?

## What works

`get_bee_treatment_guard` (`tools/livestock/bees.ts:20-91`) reports `miteLevel`, `healthPct`, `honeyKg`, `supersOn`, `condemns`, `inWithdrawal`, `withdrawalDaysRemaining`, `honeySaleBlocked`, `lotHoldActive` and `standingHit`, with enabling tools. `ApiaryObservation` publishes `miteLevel`, `miteDynamics` (`accumulatedMiteGrowth`, `treatmentWindowOpen`, `withdrawalUntilTick`) and `varroaSeasonFactor` (`observe.ts:1005-1046`; `observe-views.ts:2068,2098-2106`). Alerts report mite load and season (`bees.ts:771-780`). `source-verified`; `lat.md/livestock.md#Apiary` and `lat.md/precision-agronomy.md#Pest pressure`.

## What is broken / missing

**OPEN F39-03 (MEDIUM) — treatment-season perception split across tools.** `get_apiary_quality` (`foundation.ts:609-663`) returns `miteLevel` but not `varroaSeasonFactor` or `miteDynamics`, though `ApiaryObservation` carries both. An agent using the primary quality tool cannot read the brood-season signal that determines when treatment pays. `source-verified`.

**OPEN F39-02 (MEDIUM)** — the mite alert's season clause is discussed in stage 2.

## How to fix

Add `varroaSeasonFactor` and `miteDynamics` to the `apiaryQuality` row in `foundation.ts:634-662`, computed with the same `varroaSeasonFactor(clock.day)` helper used by `projectApiaryBlocks`.
