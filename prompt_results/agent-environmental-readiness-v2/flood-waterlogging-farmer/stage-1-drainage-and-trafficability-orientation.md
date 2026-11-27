# Stage 1 — Drainage and trafficability orientation

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL.**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:435-`) surfaces tile capacity and access state through `buildObservation`: `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `outletBlocked`/`outletControl` (`src/farmbench/engine/observe-views.ts:1811-1830`), plus `pondDepthMm` (`:1753-1760`), `trafficabilityReason` (`:1761`), `waterFilledPoreSpace` (`:1751-1752`) and `rainMmLast24h/48h` (`:1834-1835`).
- `src/farmbench/engine/soil.ts#isTrafficable` (`:630-632`) delegates to `#soilTrafficabilityReason` (`:462-472`): frozen < 2 °C, plant-available water ≥ 0.85 or WFPS ≥ 0.75 blocks work. `agronomy.ts:955-970` adds `tileReopensField` as an override and a hard `!floodActive` veto.
- `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:178-196`) derates the design coefficient for condition, blowout, blocked outlet and controlled drainage — so the agent sees the *effective* capacity, not just a label.

Design intent: `lat.md/land-water.md#Drainage`; `lat.md/weather.md#Work windows` (enabling tool `install_tile` for a trafficability block).
