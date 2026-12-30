# 4. Best and worst field conditions

## Scope

Best: trafficable, stone-free, frost-free beet field lifted into a prepared clamp. Worst: mud, frost, compacted/stony seedbed, a delayed lift into freezing nights, a pass forced through a trafficability gate. Verify `weatherWearMultiplier` (×2.5 mud, ×1.6 frozen, ×1.5 forced), cold-season wearFactor 4 vs 0.5 in season, `machineGrounded` and `machineWorkRateFactor` thresholds, and that trafficability, stone class, frost forecast and tare risk reach `buildObservation`.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Weather wear multiplier | `engine/machinery.ts#weatherWearMultiplier` 166 | source-verified | Pass — mud ×2.5, frozen ×1.6, forced-traffic ×1.5, combined on the same call |
| Cold-season wear factor | `COLD_WEAR_MULTIPLIER = 4` (`engine/machinery.ts` 154); `machinery-system.ts` wearFactor = freezing ? 4 : 0.5, ×(1+fuelQuality)×(1+fouling) | source-verified | Pass — 4 in a freeze vs 0.5 in season |
| Wear per period capped at 5 condition | `applyMachineWear` (`engine/machinery.ts` 252) = `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overload))` | source-verified | Pass — persisted as `condition` and `engineHours` |
| Grounding threshold | `machineGrounded` (`engine/machinery.ts` 767) — condition < 40 | source-verified | Pass — persisted condition read on every capability verdict |
| Work rate factor | `machineWorkRateFactor` 362 | source-verified | Pass — 1 at ≥70, 0.8–0.9 at 40–69 (58 → 0.86), 0 below 40 |
| Trafficability gate | `registry-work-order-activation.ts` trafficability gate + `work-environment` slip; `{trafficOverride}` forces the pass with the ×1.5 wear multiplier and a notice | source-verified | Pass — mud slows/blocks and the forced path is priced |
| Trafficability forecast on observation | `engine/observe.ts` / `observe-views.ts` (trafficability, soil moisture, 7-day rain) | source-verified | Pass — `buildObservation` (`engine/observe.ts` 5509) publishes trafficability and rain before commit |
| Stone class on observation | `observe` field block + `soilClass` / `stone` fields | source-verified | Pass — stone class reaches the observation; the rock-trap/bruise path applies at harvest |
| Frost forecast on observation | `engine/observe.ts` (forecast min °C, frost risk); `harvest-gates.ts` (`forwardHarvestForecastMinC`, `harvestFrostOutcome`) | source-verified | Pass — the harvest gate reads the seeded 4-day forecast and refuses with `FROST_RISK` unless overridden; the refusal is specific and non-destructive |
| Tare risk on observation | `get_field_status` sugar-beet block (`tools/registry/observability.ts` 1033 — `sugarBeetQuality`), plus `buildObservation` crop-quality outlook | source-verified | Pass — sugar %, tare %, grade and value factor are published before the lift |
| Frost loss to stored roots | `applyRootFrostExposure` (`engine/crop-quality.ts` 505) via agronomy Night | source-verified | Pass — unprotected clamps shrink quantity/value by `min(5%, −tMin×0.5 %)` per freezing night |
| Mud/frost/forced values use persisted truth, not caller labels | callers read the machine's persisted condition and the weather context in `createMachinerySystem` | source-verified | Pass — the scheduler's work-weather context is built from `weatherForRunDay`/`weatherForField` |

## End-to-end trace

- **Public tool/action**: `get_observation` (`buildObservation`), `get_field_status`, `get_weather`, `harvest_field` (frost gate + override), `advance_one_day`.
- **Schema**: observation tools share action/cursor keys; `harvest_field` admits `frostOverride` (boolean) and `trafficOverride` on work-order tune.
- **Handler**: `harvest_field` → `harvestWindowBlock` (`tools/harvest-gates.ts`) → `harvestFrostOutcome` → `harvestFrostRefusal`; observation handlers read `buildObservation`.
- **Engine mutation**: machine condition via `applyMachineWear` at tick; clamp quantity/value via `applyRootFrostExposure`.
- **Scheduler/Night**: `createMachinerySystem` builds the work-weather context every tick and calls `applyMachineWear`; agronomy Night applies root frost exposure.
- **Persisted state**: `machine.condition`, `machine.engineHours`, `inventory[].quantity/valueCents/storageQuality`, `notices`.
- **Observation/alert**: `buildObservation` (trafficability, rain, frost forecast, rootLotQuality, rootHoldingAlerts), `ROOT_FROST_EXPOSURE` notices (`enablingTool: configure_root_store`).
- **Ledger/NAV**: frost shrink reduces lot value; wear lowers `resaleValueCents` via `withRecomputedResale`.
- **Invariants**: `assertStateInvariants` (weather/condition bounds) after invoke and at tick close.
- **Exact source symbols**: `weatherWearMultiplier`, `COLD_WEAR_MULTIPLIER`, `applyMachineWear`, `machineGrounded`, `machineWorkRateFactor`, `applyRootFrostExposure`, `harvestFrostOutcome`, `harvestFrostRefusal`.

## Verdict

**Fully functional** for field-condition pricing and disclosure. The worst-case chain (mud → forced pass → wear; frost → `FROST_RISK` refusal or frost-deficient lot; late lift → tare/sugar decline) is wired end to end in source.
