# Findings and fixes — Wind turbine site (wind)

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## WI-01 — Decommission liability has no discharge or execution seam (Medium)

**Evidence:** Same source evidence as SO-01: `diversified-enterprises.ts:604-632` books the 10% liability; no consumer discharges it (`:227,401,642,699-703`, invariants `:261`, observation `diversification.ts:610,683`). Source-verified absence.

**Exact fix:** Add `decommission_energy_site` to `src/farmbench/engine/diversified-enterprises.ts` with a single ledger discharge and expose it in `src/farmbench/tools/registry/diversification.ts`.

**Positive regression scenario:** Decommissioning a wind site clears the field `energyUse`, removes the structure and releases the payable once.

**Negative regression scenario:** A second decommission call returns a specific non-destructive code and posts no cash.

## WI-02 — Published regime wind multipliers reach settlement only indirectly (Medium)

**Evidence:** `REGIME_SOLAR_WIND` lists wind multipliers drought 1.05 / wet 1.2 / heat 0.9 / cool 1.15 (`weather.ts:1625-1638`), applied to daily `windMs` at `:1566`. Settlement instead computes `windResourceMultiplier(windSeasonMeanMs(...))` (`diversification.ts:218-227`; helpers at `diversified-enterprises.ts:143-162`), i.e. mean daily wind divided by `ENERGY_WIND_REFERENCE_MS` and clamped to [0.4,1.6]. The effect is close but the literal constants are not directly applied at settlement and are not separately observable. Source-verified.

**Exact fix:** Expose the settlement wind multiplier and reference speed in `get_enterprise_status` alongside `lastSettledWindMultiplier`, and add a regression that forces drought/wet/cool regimes and asserts the ordered generation response; alternatively pass the published regime multiplier directly into `settleEnergyContracts` for wind.

**Positive regression scenario:** A wet regime yields strictly more wind kWh than neutral and a heat regime strictly less, with the applied multiplier visible in observation.

**Negative regression scenario:** Missing daily wind readings fall back to the reference multiplier of 1 and must not mint generation.

## WI-03 — Cited symbol paths are partly stale (Low)

**Evidence:** `ENERGY_CONTRACTED_FLOOR_SHARE` is exported (`diversified-enterprises.ts:105`); `solarMjToday` lives in `observe-views.ts:1845`. `energyKwhForDay` exists but is the solar helper and, correctly, is not called for wind settlement (`settleEnergyContracts:797-800`). Source-verified doc drift.

**Exact fix:** Correct the prompt's symbol table and state explicitly that `energyKwhForDay` must remain solar-only.

**Positive regression scenario:** A reader navigates to the live symbols and sees the wind branch at diversified-enterprises.ts:797-800.

**Negative regression scenario:** No behavioural change; documentation-only regression.
