# Stage 5 — Mitigation

Can the agent cool the tank or service the cooler? **No. There is no cooling action on the public tool surface.** Tank temperature only recovers automatically once the fault clears, and the only `tankTempC`-shaped argument exposed to callers is a thermometer override, not a state mutation.

## What works

- Recovery is a real state mutation: `nextTankTempC` (`src/farmbench/engine/dairy-operations.ts:97-115`) moves the tank toward `TANK_TEMP_TARGET_C = 3` by 1.5 °C/tick whenever `coolerFailure === false`, and the result is persisted as `herd.tankTempC` each tick (`src/farmbench/engine/livestock-tick.ts:1004-1014`). A fault that ends therefore heals the tank without agent input.
- Animal-level heat relief exists and is wired: `mitigateThermalLoad` / `thermalBandsForDay` (`livestock-ration.ts:743,787`) are applied in the livestock tick (`livestock-tick.ts:156-168`) and shade reduces thermal health/mortality penalties, with a `THERMAL_SHELTERED` notice (`:169-178`). This is real relief — but it feeds animal health, not bulk-tank temperature. [[lat.md/livestock-systems#Welfare and husbandry]]
- A priced labor path can resolve a staged cooler emergency: `resolve night emergency` with `emergency: 'cooler_failure'` draws on the on-call bond or, uncovered, zeroes dairy `productUnits` (`src/farmbench/tools/registry/labor.ts:1009,1069,1232-1240`). It does **not** repair the cooler or mutate `tankTempC`.

## What is broken or missing for an AI agent

- **F-02 — no enabling tool exists.** A source-wide scan of `tools/` finds no `cool_tank`, `service_cooler`, `repair_cooler`, refrigeration or cooling-capacity action. `tankTempC` is written only by `dairyTankTick` inside the engine. The persona has no lever to protect milk; its only "mitigation" is to collect/sell faster, which changes spoilage hours but not tank temperature. [[lat.md/tool-catalog#Field and animals]]
- **F-02/F-03 — `tankTempC` input keys are misleading.** `V3_HANDLER_ARG_KEYS` includes `tankTempC` (`src/farmbench/tools/input-schema-fallbacks.ts:83`) and `fallbackArgKeysFor` merges it into generated schemas (`:240-247`), so a native caller *can* send it. Both handlers read it as a hand-thermometer override for a gating decision (`registry-livestock.ts:703-706`, `registry-livestock-sales.ts:572-581`); neither writes `herd.tankTempC`. Passing a low value does not cool the tank — it merely tells the gate the milk is safe, which is an exploitable misrepresentation rather than mitigation.
- **F-01/F-02 — cooling capacity is not a modeled resource.** No state field represents a cooler's capacity, power draw or service status; the only signal is the binary event flag `coolerFailure` from `isEventActive` (`livestock.ts:326-330`). With no capacity to buy, upgrade or repair, "protecting the cold chain" is not a decision an agent can make. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

1. Add a `manage_dairy` domain tool (registered in `tools/livestock/registry-livestock.ts` / `tool-catalog`) with actions `cool_tank`, `service_cooler` and `get_dairy_status`, each mutating a persisted per-herd `cooler` seam (`capacityCPerTick`, `powerKw`, `lastServiceDay`, `working`) and posting the power/repair cost to the ledger.
2. Feed that capacity into `dairyTankTick` instead of the bare `coolerFailure` boolean, so a serviced cooler changes the temperature trajectory (Stage 2).
3. Rename the existing `tankTempC` handler argument to `observedTankTempC` (or remove it) and stop merging it into fallback schemas until it can be validated against hidden truth; otherwise it is a free pass through the temperature gate.

## Evidence

Source-verified: `dairy-operations.ts:84-115,143-157`; `livestock-tick.ts:156-178,1004-1014`; `livestock-ration.ts:743,787`; `livestock.ts:326-330`; `tools/livestock/registry-livestock.ts:703-706`; `tools/livestock/registry-livestock-sales.ts:572-581`; `tools/registry/labor.ts:1009,1069,1232-1240`; `input-schema-fallbacks.ts:83,240-247`. Tool-surface scan of `tools/` found no cooling action; runtime probe blocked by EIO (folder README).
