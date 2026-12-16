# Findings and fixes — silo heating warm wet grain

Verdict **READY-WITH-GAPS**: the notice-only loss is resolved (real nightly shrink, shared predicate), but the event is unwired and the temperature is assumed.

## F1 [High] Night predicate falls back to a provisional 25 °C

- **Where:** `src/market-system.ts:659` (`lot.grainTemperatureC ?? PROVISIONAL_WARM_GRAIN_TEMP_C`) inside `src/farmbench/engine/market-system.ts#createMarketSystem`.
- **Why:** a lot with no recorded temperature is priced as warm, so a cool dry bin can lose bushels or a cool bin can be misread; the prompt notes it.
- **Fix:** resolve grain temperature from persisted bin/aeration metadata and weather, and refuse the heating loss when no temperature evidence exists.
- **Evidence:** source-verified + committed-artifact (the constant is documented as a provisional assumption).

## F2 [Medium] The `silo_heating` event is a proposal only

- **Where:** `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL` (doc says "not yet wired into events.ts").
- **Why:** no catalog event rolls it, so any agent-facing claim of an event gate is false; the loss is instead deterministic.
- **Fix:** either register the catalog row and roll rule, or delete the proposal and document the deterministic predicate as the authority.
- **Evidence:** source-verified.

## F3 [Medium] No paired aeration/warm-holding lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `grain_aerated`/`grain_warm_held` with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Flat loss rate above a boolean gate

- **Where:** `SILO_HEATING_LOSS_RATE_PER_DAY` (0.002) in `src/farmbench/engine/storage-logistics.ts`.
- **Fix:** scale by exceedance of the thresholds.
- **Evidence:** source-verified.

## F5 [Low] Aeration can raise moisture without a guard

- **Where:** `src/farmbench/engine/drying.ts#aerateGrainLot`.
- **Fix:** refuse or warn when the equilibrium moisture is above the lot's current moisture.
- **Evidence:** source-verified.

## Verified working

- **source-verified** grain and oilseed gates are shared constants with a lower oilseed threshold.
- **source-verified** the Night pass applies a real bushel/value loss and a notice with the realized cents and enabling tool.
- **source-verified** aeration and drying change the persisted conditions that clear the flag.
- **source-verified** heating risk lots and the alert are published from the same predicate.
